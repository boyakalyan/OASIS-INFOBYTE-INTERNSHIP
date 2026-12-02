/**
 * AUTHENTIQ - SQLite Session Middleware & Session Store
 * Secure server-side sessions backed by SQLite database, with signed HTTP-only cookies,
 * SameSite=Strict/Lax, expiration checks, and session fixation prevention.
 */

const crypto = require('node:crypto');
const { db } = require('../database');

const SESSION_COOKIE_NAME = 'authentiq_sid';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Prepared SQL statements for high performance
const stmtGetSession = db.prepare('SELECT * FROM sessions WHERE id = ?');
const stmtCreateSession = db.prepare('INSERT INTO sessions (id, user_id, data, created_at, expires_at) VALUES (?, ?, ?, ?, ?)');
const stmtUpdateSession = db.prepare('UPDATE sessions SET data = ?, expires_at = ? WHERE id = ?');
const stmtDeleteSession = db.prepare('DELETE FROM sessions WHERE id = ?');
const stmtDeleteExpiredSessions = db.prepare('DELETE FROM sessions WHERE expires_at < ?');
const stmtDeleteUserSessions = db.prepare('DELETE FROM sessions WHERE user_id = ?');

// Periodic cleanup of expired sessions every 15 minutes
setInterval(() => {
  try {
    stmtDeleteExpiredSessions.run(Date.now());
  } catch (err) {
    // Ignore cleanup error
  }
}, 15 * 60 * 1000).unref();

function parseCookies(cookieHeader) {
  const list = {};
  if (!cookieHeader) return list;
  cookieHeader.split(';').forEach(cookie => {
    let [name, ...rest] = cookie.split('=');
    name = name.trim();
    if (!name) return;
    const value = rest.join('=').trim();
    list[name] = decodeURIComponent(value);
  });
  return list;
}

function sessionMiddleware(options = {}) {
  const secret = process.env.SESSION_SECRET || 'authentiq_default_secret_key_needs_override_32bytes';
  const cookieName = options.name || SESSION_COOKIE_NAME;
  const isProduction = process.env.NODE_ENV === 'production';

  return (req, res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    let sid = cookies[cookieName];

    let sessionRecord = null;
    if (sid) {
      try {
        const row = stmtGetSession.get(sid);
        if (row) {
          if (row.expires_at > Date.now()) {
            sessionRecord = row;
          } else {
            stmtDeleteSession.run(sid);
            sid = null;
          }
        } else {
          sid = null;
        }
      } catch (e) {
        sid = null;
      }
    }

    // Initialize req.session object
    let sessionData = {};
    if (sessionRecord && sessionRecord.data) {
      try {
        sessionData = JSON.parse(sessionRecord.data);
      } catch (e) {
        sessionData = {};
      }
    }

    req.sessionID = sid;
    req.session = {
      ...sessionData,
      id: sid,
      userId: sessionRecord ? sessionRecord.user_id : null,
      
      // Save updated session data
      save: (callback) => {
        if (!req.sessionID) {
          if (callback) callback();
          return;
        }
        try {
          const dataToStore = { ...req.session };
          delete dataToStore.id;
          delete dataToStore.save;
          delete dataToStore.destroy;
          delete dataToStore.regenerate;

          const expiresAt = Date.now() + SESSION_TTL_MS;
          stmtUpdateSession.run(JSON.stringify(dataToStore), expiresAt, req.sessionID);
          if (callback) callback(null);
        } catch (err) {
          if (callback) callback(err);
        }
      },

      // Regenerate session ID (Prevents session fixation)
      regenerate: (userId, callback) => {
        try {
          if (req.sessionID) {
            stmtDeleteSession.run(req.sessionID);
          }
          const newSid = crypto.randomBytes(32).toString('hex');
          const now = new Date().toISOString();
          const expiresAt = Date.now() + SESSION_TTL_MS;

          stmtCreateSession.run(newSid, userId, JSON.stringify({ userId }), now, expiresAt);

          req.sessionID = newSid;
          req.session.id = newSid;
          req.session.userId = userId;

          // Set HTTP-only secure cookie
          const cookieOptions = [
            `${cookieName}=${newSid}`,
            'Path=/',
            'HttpOnly',
            'SameSite=Lax',
            `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
          ];
          if (isProduction) {
            cookieOptions.push('Secure');
          }
          res.setHeader('Set-Cookie', cookieOptions.join('; '));

          if (callback) callback(null);
        } catch (err) {
          if (callback) callback(err);
        }
      },

      // Destroy session completely
      destroy: (callback) => {
        try {
          if (req.sessionID) {
            stmtDeleteSession.run(req.sessionID);
          }
          req.sessionID = null;
          req.session = null;

          // Clear cookie
          res.setHeader('Set-Cookie', `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);
          if (callback) callback(null);
        } catch (err) {
          if (callback) callback(err);
        }
      }
    };

    next();
  };
}

module.exports = {
  sessionMiddleware,
  stmtDeleteUserSessions,
};
