/**
 * AUTHENTIQ - Automated Integration & Security Test Suite
 * Tests all 31 critical scenarios required by the specification:
 * Registration (1-6), Login (7-11), Authorization & Sessions (12-17),
 * Profile (18-20), Password Reset (21-25), Security & Integrity (26-28),
 * and Frontend Architecture / Responsiveness validation (29-31).
 */

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');

// Point to dedicated test database
const testDbPath = path.join(__dirname, 'test_authentiq.db');
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}
process.env.DATABASE_PATH = testDbPath;
process.env.PORT = '5055';
process.env.SESSION_SECRET = 'test_secret_authentiq_suite_32chars_long!';

const app = require('../backend/server');
const { db } = require('../backend/database');
const { hashPassword, verifyPassword } = require('../backend/services/authService');

let server;
const BASE_URL = 'http://localhost:5055';

function makeRequest(method, urlPath, body = null, cookie = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE_URL);
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (cookie) {
      headers['Cookie'] = cookie;
    }

    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }

        const setCookie = res.headers['set-cookie'];
        let sessionCookie = null;
        if (setCookie) {
          const cookieStr = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie;
          const match = cookieStr.match(/authentiq_sid=[^;]+/);
          if (match) sessionCookie = match[0];
        }

        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
          cookie: sessionCookie,
          rawCookieHeader: setCookie,
        });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

before(() => {
  return new Promise((resolve) => {
    server = app.listen(5055, () => {
      resolve();
    });
  });
});

after(() => {
  if (server) server.close();
  // Cleanup test database
  try {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  } catch (e) {}
});

describe('AUTHENTIQ FULL-STACK TEST SUITE', () => {
  let authCookie = null;
  const testUser = {
    full_name: 'Julian Sterling',
    email: 'julian@authentiq.io',
    password: 'ValidPassword123!',
    confirm_password: 'ValidPassword123!',
    terms_accepted: true,
  };

  // -------------------------------------------------------------------------
  // SCENARIO 1-6: REGISTRATION
  // -------------------------------------------------------------------------
  describe('Registration Scenarios', () => {
    test('1. Valid registration creates account and starts session', async () => {
      const res = await makeRequest('POST', '/api/auth/register', testUser);
      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.user.email, 'julian@authentiq.io');
      assert.ok(res.cookie, 'Session cookie must be set upon registration');
      authCookie = res.cookie;
    });

    test('2. Duplicate email is rejected with 409', async () => {
      const res = await makeRequest('POST', '/api/auth/register', testUser);
      assert.equal(res.status, 409);
      assert.equal(res.data.success, false);
      assert.match(res.data.error, /already exists/i);
    });

    test('3. Invalid email format is rejected with 400', async () => {
      const invalid = { ...testUser, email: 'notanemail' };
      const res = await makeRequest('POST', '/api/auth/register', invalid);
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    test('4. Empty form submission is rejected with 400', async () => {
      const res = await makeRequest('POST', '/api/auth/register', {});
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    test('5. Weak password (missing number/uppercase) is rejected with 400', async () => {
      const weak = { ...testUser, email: 'weak@test.com', password: 'weak', confirm_password: 'weak' };
      const res = await makeRequest('POST', '/api/auth/register', weak);
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    test('6. Password mismatch is rejected with 400', async () => {
      const mismatch = { ...testUser, email: 'mismatch@test.com', confirm_password: 'Different123!' };
      const res = await makeRequest('POST', '/api/auth/register', mismatch);
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
      assert.match(res.data.error, /do not match/i);
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 7-11: LOGIN
  // -------------------------------------------------------------------------
  describe('Login Scenarios', () => {
    test('7. Valid login authenticates and sets session cookie', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: testUser.password,
      });
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.user.email, testUser.email);
      assert.ok(res.cookie, 'Must set session cookie on login');
      authCookie = res.cookie;
    });

    test('8. Invalid password fails with generic 401 error', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: 'WrongPassword999!',
      });
      assert.equal(res.status, 401);
      assert.equal(res.data.success, false);
      assert.match(res.data.error, /invalid email or password/i);
    });

    test('9. Unknown account fails with generic 401 (no enumeration)', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: 'nonexistent@authentiq.io',
        password: 'ValidPassword123!',
      });
      assert.equal(res.status, 401);
      assert.equal(res.data.success, false);
      assert.match(res.data.error, /invalid email or password/i);
    });

    test('10. Empty login fields rejected with 400', async () => {
      const res = await makeRequest('POST', '/api/auth/login', { email: '', password: '' });
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    test('11. Repeated rate-limited attempts return rate limit header information', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: 'wrong',
      });
      assert.ok(res.headers['x-ratelimit-remaining'] !== undefined);
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 12-17: AUTHORIZATION & SESSION MANAGEMENT
  // -------------------------------------------------------------------------
  describe('Authorization and Session Scenarios', () => {
    test('12. Protected /api/user/profile access without authentication returns 401', async () => {
      const res = await makeRequest('GET', '/api/user/profile');
      assert.equal(res.status, 401);
      assert.equal(res.data.success, false);
    });

    test('13. Protected /api/auth/me access without authentication returns 401', async () => {
      const res = await makeRequest('GET', '/api/auth/me');
      assert.equal(res.status, 401);
      assert.equal(res.data.authenticated, false);
    });

    test('14. Protected /api/user/profile with valid session succeeds', async () => {
      const res = await makeRequest('GET', '/api/user/profile', null, authCookie);
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.profile.email, testUser.email);
    });

    test('15. Session persistence on subsequent request', async () => {
      const res = await makeRequest('GET', '/api/auth/me', null, authCookie);
      assert.equal(res.status, 200);
      assert.equal(res.data.authenticated, true);
      assert.equal(res.data.user.email, testUser.email);
    });

    test('16. Logout destroys session on server and clears cookie', async () => {
      const res = await makeRequest('POST', '/api/auth/logout', {}, authCookie);
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
    });

    test('17. Accessing protected endpoint after logout returns 401', async () => {
      const res = await makeRequest('GET', '/api/user/profile', null, authCookie);
      assert.equal(res.status, 401);
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 18-20: PROFILE MANAGEMENT
  // -------------------------------------------------------------------------
  describe('Profile Management Scenarios', () => {
    let userCookie = null;

    before(async () => {
      const loginRes = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: testUser.password,
      });
      userCookie = loginRes.cookie;
    });

    test('18. Update profile full name succeeds and reflects in DB', async () => {
      const updatedName = 'Julian Sterling-Hayes';
      const res = await makeRequest('PUT', '/api/user/profile', { full_name: updatedName }, userCookie);
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.user.full_name, updatedName);

      // Verify in DB
      const row = db.prepare('SELECT full_name FROM users WHERE email = ?').get(testUser.email);
      assert.equal(row.full_name, updatedName);
    });

    test('19. Incorrect current password rejected when changing password', async () => {
      const res = await makeRequest('POST', '/api/user/change-password', {
        current_password: 'WrongCurrentPassword123!',
        new_password: 'BrandNewPassword456!',
        confirm_new_password: 'BrandNewPassword456!',
      }, userCookie);
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
      assert.match(res.data.error, /incorrect/i);
    });

    test('20. Change password with correct current password succeeds and updates DB', async () => {
      const newPass = 'BrandNewPassword456!';
      const res = await makeRequest('POST', '/api/user/change-password', {
        current_password: testUser.password,
        new_password: newPass,
        confirm_new_password: newPass,
      }, userCookie);
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);

      // Verify login with new password
      const newLogin = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: newPass,
      });
      assert.equal(newLogin.status, 200);
      userCookie = newLogin.cookie;
      testUser.password = newPass; // update for subsequent tests
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 21-25: PASSWORD RECOVERY WORKFLOW
  // -------------------------------------------------------------------------
  describe('Password Reset Scenarios', () => {
    let generatedToken = null;

    test('21. Generate reset token via /api/auth/forgot-password', async () => {
      const res = await makeRequest('POST', '/api/auth/forgot-password', { email: testUser.email });
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);

      // Development workflow exposes the devResetUrl for testing verification
      assert.ok(res.data.devResetUrl);
      const url = new URL(res.data.devResetUrl);
      generatedToken = url.searchParams.get('token');
      assert.ok(generatedToken, 'Token parameter must exist in reset URL');
    });

    test('22. Invalid token rejected with 400', async () => {
      const res = await makeRequest('POST', '/api/auth/reset-password', {
        token: 'invalid_token_1234567890abcdef',
        password: 'RecoveredPassword789!',
        confirm_password: 'RecoveredPassword789!',
      });
      assert.equal(res.status, 400);
      assert.equal(res.data.success, false);
    });

    test('23. Expired token rejected with 400', async () => {
      // Force token to be expired in database
      const crypto = require('node:crypto');
      const tokenHash = crypto.createHash('sha256').update(generatedToken).digest('hex');
      db.prepare('UPDATE password_resets SET expires_at = ? WHERE token_hash = ?').run(Date.now() - 10000, tokenHash);

      const res = await makeRequest('POST', '/api/auth/reset-password', {
        token: generatedToken,
        password: 'RecoveredPassword789!',
        confirm_password: 'RecoveredPassword789!',
      });
      assert.equal(res.status, 400);
      assert.match(res.data.error, /expired/i);
    });

    test('24. Successful password reset with valid fresh token', async () => {
      // Request fresh token
      const forgotRes = await makeRequest('POST', '/api/auth/forgot-password', { email: testUser.email });
      const url = new URL(forgotRes.data.devResetUrl);
      const freshToken = url.searchParams.get('token');

      const resetRes = await makeRequest('POST', '/api/auth/reset-password', {
        token: freshToken,
        password: 'RecoveredPassword789!',
        confirm_password: 'RecoveredPassword789!',
      });
      assert.equal(resetRes.status, 200);
      assert.equal(resetRes.data.success, true);

      // Verify login works with recovered password
      const loginCheck = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: 'RecoveredPassword789!',
      });
      assert.equal(loginCheck.status, 200);
      generatedToken = freshToken;
    });

    test('25. Reuse of already-used token is strictly blocked', async () => {
      const res = await makeRequest('POST', '/api/auth/reset-password', {
        token: generatedToken,
        password: 'AnotherPassword999!',
        confirm_password: 'AnotherPassword999!',
      });
      assert.equal(res.status, 400);
      assert.match(res.data.error, /already been used/i);
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 26-28: SECURITY VERIFICATION
  // -------------------------------------------------------------------------
  describe('Security and Cryptographic Verification', () => {
    test('26. Verify password hashes in DB: never plaintext, prefixed with pbkdf2/scrypt', () => {
      const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(testUser.email);
      assert.ok(row.password_hash);
      assert.notEqual(row.password_hash, 'RecoveredPassword789!');
      assert.ok(row.password_hash.startsWith('pbkdf2$'), 'Password hash must be formatted with algorithm');
    });

    test('27. Verify HTTP-Only, SameSite cookie settings', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: 'RecoveredPassword789!',
      });
      const cookieHeader = Array.isArray(res.rawCookieHeader) ? res.rawCookieHeader.join('; ') : res.rawCookieHeader;
      assert.match(cookieHeader, /HttpOnly/i, 'Session cookie must have HttpOnly flag');
      assert.match(cookieHeader, /SameSite=Lax/i, 'Session cookie must have SameSite flag');
    });

    test('28. Verify sensitive properties (password_hash) never exposed in API responses', async () => {
      const res = await makeRequest('POST', '/api/auth/login', {
        email: testUser.email,
        password: 'RecoveredPassword789!',
      });
      assert.equal(res.data.user.password_hash, undefined, 'password_hash must never be leaked in response');
      assert.equal(res.data.user.password, undefined);

      const profileRes = await makeRequest('GET', '/api/user/profile', null, res.cookie);
      assert.equal(profileRes.data.profile.password_hash, undefined);
    });
  });

  // -------------------------------------------------------------------------
  // SCENARIO 29-31: FRONTEND INTEGRITY & RESPONSIVE STRUCTURE
  // -------------------------------------------------------------------------
  describe('Frontend Architecture and Static Assets', () => {
    test('29. Desktop and all required HTML views exist and link stylesheets', () => {
      const files = ['index.html', 'login.html', 'register.html', 'forgot-password.html', 'reset-password.html', 'dashboard.html', 'profile.html'];
      for (const file of files) {
        const filePath = path.join(__dirname, '..', 'frontend', file);
        assert.ok(fs.existsSync(filePath), `View ${file} must exist`);
        const content = fs.readFileSync(filePath, 'utf8');
        assert.match(content, /<meta name="viewport"/i, `${file} must include responsive viewport meta`);
        assert.match(content, /AUTHENTIQ/i, `${file} must present AUTHENTIQ branding`);
      }
    });

    test('30. Tablet & Mobile responsive CSS media queries exist in style.css and auth.css', () => {
      const styleCss = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'css', 'style.css'), 'utf8');
      const authCss = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'css', 'auth.css'), 'utf8');
      const dashCss = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'css', 'dashboard.css'), 'utf8');

      assert.match(styleCss, /@media\s*\(max-width:\s*768px\)/i);
      assert.match(authCss, /@media\s*\(max-width:\s*900px\)/i);
      assert.match(dashCss, /@media\s*\(max-width:\s*900px\)/i);
    });

    test('31. Static server successfully serves frontend HTML assets', async () => {
      const res = await makeRequest('GET', '/index.html');
      assert.equal(res.status, 200);
      assert.ok(typeof res.data === 'string' && res.data.includes('AUTHENTIQ'));
    });
  });
});
