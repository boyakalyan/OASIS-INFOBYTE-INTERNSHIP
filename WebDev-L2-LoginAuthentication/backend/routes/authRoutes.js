/**
 * AUTHENTIQ - Auth Routes
 * Handles Register, Login, Logout, Session check, Forgot Password, Reset Password.
 */

const express = require('express');
const router = express.Router();
const { db } = require('../database');
const {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  hashToken,
  generateId,
  validatePasswordStrength,
  validateEmail,
} = require('../services/authService');
const { sendPasswordResetEmail } = require('../services/emailService');
const { createRateLimiter } = require('../middleware/authMiddleware');

// Prepared statements for auth operations
const stmtFindUserByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const stmtInsertUser = db.prepare(`
  INSERT INTO users (id, full_name, email, password_hash, created_at, updated_at, last_login_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const stmtUpdateLastLogin = db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?');
const stmtInsertResetToken = db.prepare(`
  INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at)
  VALUES (?, ?, ?, ?, ?)
`);
const stmtFindResetToken = db.prepare(`
  SELECT * FROM password_resets WHERE token_hash = ?
`);
const stmtMarkResetTokenUsed = db.prepare(`
  UPDATE password_resets SET used_at = ? WHERE id = ?
`);
const stmtUpdateUserPassword = db.prepare(`
  UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?
`);
const stmtDeleteSessionsForUser = db.prepare('DELETE FROM sessions WHERE user_id = ?');

// Rate limiters for security
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});

const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: 'Registration rate limit reached. Please try again later.',
});

const forgotPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many password reset requests. Please wait a few minutes.',
});

/**
 * POST /api/auth/register
 */
router.post('/register', registerLimiter, async (req, res) => {
  try {
    let { full_name, email, password, confirm_password, terms_accepted } = req.body;

    // Normalization & Validation
    if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
      return res.status(400).json({ success: false, error: 'Full name is required' });
    }
    if (!email || !validateEmail(email)) {
      return res.status(400).json({ success: false, error: 'A valid email address is required' });
    }
    if (!password || !confirm_password) {
      return res.status(400).json({ success: false, error: 'Password and confirm password are required' });
    }
    if (password !== confirm_password) {
      return res.status(400).json({ success: false, error: 'Passwords do not match' });
    }
    if (!terms_accepted) {
      return res.status(400).json({ success: false, error: 'You must accept the terms and conditions' });
    }

    const strengthCheck = validatePasswordStrength(password);
    if (!strengthCheck.valid) {
      return res.status(400).json({ success: false, error: strengthCheck.message });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanName = full_name.trim();

    // Check duplicate email
    const existing = stmtFindUserByEmail.get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email address already exists' });
    }

    // Hash password securely
    const passwordHash = await hashPassword(password);
    const userId = generateId();
    const now = new Date().toISOString();

    // Insert user into SQLite database
    stmtInsertUser.run(userId, cleanName, normalizedEmail, passwordHash, now, now, now);

    // Establish authenticated session immediately (session fixation prevented)
    req.session.regenerate(userId, (err) => {
      if (err) {
        console.error('Session establishment error:', err);
        return res.status(500).json({ success: false, error: 'Failed to establish session after registration' });
      }

      return res.status(201).json({
        success: true,
        message: 'Registration successful! Welcome to AUTHENTIQ.',
        user: {
          id: userId,
          full_name: cleanName,
          email: normalizedEmail,
          created_at: now,
        }
      });
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'An unexpected server error occurred during registration' });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ success: false, error: 'Please enter both email and password' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = stmtFindUserByEmail.get(normalizedEmail);

    // Security practice: use constant-time dummy verification if user is not found to prevent timing attack enumeration
    if (!user) {
      await verifyPassword('dummy-password-check', 'pbkdf2$100000$0123456789abcdef0123456789abcdef$0123456789abcdef');
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const isMatch = await verifyPassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Update last login
    const now = new Date().toISOString();
    stmtUpdateLastLogin.run(now, user.id);

    // Regenerate session to prevent fixation
    req.session.regenerate(user.id, (err) => {
      if (err) {
        console.error('Session establishment error:', err);
        return res.status(500).json({ success: false, error: 'Failed to establish login session' });
      }

      res.json({
        success: true,
        message: 'Authentication successful',
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          created_at: user.created_at,
          last_login_at: now,
        }
      });
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'An unexpected server error occurred during sign-in' });
  }
});

/**
 * GET /api/auth/me
 * Check current authenticated session
 */
router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ success: false, authenticated: false, error: 'Not authenticated' });
  }

  const stmtGetUser = db.prepare('SELECT id, full_name, email, created_at, updated_at, last_login_at FROM users WHERE id = ?');
  const user = stmtGetUser.get(req.session.userId);

  if (!user) {
    req.session.destroy();
    return res.status(401).json({ success: false, authenticated: false, error: 'User does not exist' });
  }

  res.json({
    success: true,
    authenticated: true,
    user,
  });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      return res.json({ success: true, message: 'Logged out successfully' });
    });
  } else {
    res.json({ success: true, message: 'Already logged out' });
  }
});

/**
 * POST /api/auth/forgot-password
 */
router.post('/forgot-password', forgotPasswordLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !validateEmail(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = stmtFindUserByEmail.get(normalizedEmail);

    // To prevent user enumeration, always respond with success message
    const genericSuccessResponse = {
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions.',
    };

    if (!user) {
      return res.json(genericSuccessResponse);
    }

    // Generate cryptographically secure token & token hash
    const { token, tokenHash } = generateSecureToken();
    const resetId = generateId();
    const now = new Date().toISOString();
    const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour token expiration

    // Store only hashed token in database
    stmtInsertResetToken.run(resetId, user.id, tokenHash, expiresAt, now);

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5000';
    const resetUrl = `${baseUrl}/reset-password.html?token=${token}`;

    const emailResult = await sendPasswordResetEmail({
      toEmail: user.email,
      userName: user.full_name,
      resetUrl,
    });

    return res.json({
      ...genericSuccessResponse,
      ...(emailResult.mode === 'development' ? { devResetUrl: resetUrl } : {})
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ success: false, error: 'Could not process password reset request' });
  }
});

/**
 * POST /api/auth/reset-password
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password, confirm_password } = req.body;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({ success: false, error: 'Valid reset token is required' });
    }
    if (!password || !confirm_password) {
      return res.status(400).json({ success: false, error: 'Password and confirm password are required' });
    }
    if (password !== confirm_password) {
      return res.status(400).json({ success: false, error: 'Passwords do not match' });
    }

    const strengthCheck = validatePasswordStrength(password);
    if (!strengthCheck.valid) {
      return res.status(400).json({ success: false, error: strengthCheck.message });
    }

    // Hash token to look up database record
    const tokenHash = hashToken(token);
    const resetRecord = stmtFindResetToken.get(tokenHash);

    if (!resetRecord) {
      return res.status(400).json({ success: false, error: 'Invalid or expired password reset token' });
    }

    // Check if token has already been used
    if (resetRecord.used_at) {
      return res.status(400).json({ success: false, error: 'This password reset token has already been used' });
    }

    // Check expiration
    if (Date.now() > resetRecord.expires_at) {
      return res.status(400).json({ success: false, error: 'Password reset token has expired. Please request a new one.' });
    }

    // Invalidate token
    const now = new Date().toISOString();
    stmtMarkResetTokenUsed.run(now, resetRecord.id);

    // Hash new password and update user record
    const newPasswordHash = await hashPassword(password);
    stmtUpdateUserPassword.run(newPasswordHash, now, resetRecord.user_id);

    // Invalidate all active sessions for this user for security
    stmtDeleteSessionsForUser.run(resetRecord.user_id);

    res.json({
      success: true,
      message: 'Password has been successfully updated. You may now sign in with your new credentials.'
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
});

module.exports = router;
