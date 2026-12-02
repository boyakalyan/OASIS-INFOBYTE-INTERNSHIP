/**
 * AUTHENTIQ - Authentication and Authorization Middleware
 */

const { db } = require('../database');

const stmtGetUserById = db.prepare('SELECT id, full_name, email, created_at, updated_at, last_login_at FROM users WHERE id = ?');

/**
 * Require valid authenticated session for protected API routes.
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in to access this resource.',
      code: 'UNAUTHORIZED'
    });
  }

  try {
    const user = stmtGetUserById.get(req.session.userId);
    if (!user) {
      // Session exists but user was deleted
      req.session.destroy();
      return res.status(401).json({
        success: false,
        error: 'User account not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server authorization error'
    });
  }
}

/**
 * In-memory IP/identifier Rate Limiter
 * Guards login and sensitive endpoints against brute force attacks.
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 5, message = 'Too many attempts, please try again later.' }) {
  const hits = new Map();

  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();

    const record = hits.get(ip) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 0;
      record.resetTime = now + windowMs;
    }

    record.count += 1;
    hits.set(ip, record);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - record.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));

    if (record.count > max) {
      return res.status(429).json({
        success: false,
        error: message,
        code: 'RATE_LIMIT_EXCEEDED'
      });
    }

    next();
  };
}

module.exports = {
  requireAuth,
  createRateLimiter,
};
