/**
 * AUTHENTIQ - User Profile & Security Routes
 * Handles profile inspection, profile updates, and password changes.
 */

const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
} = require('../services/authService');

const stmtUpdateProfile = db.prepare('UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?');
const stmtGetUserFull = db.prepare('SELECT * FROM users WHERE id = ?');
const stmtUpdatePassword = db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?');
const stmtGetActiveSessionsCount = db.prepare('SELECT COUNT(*) as count FROM sessions WHERE user_id = ? AND expires_at > ?');
const stmtDeleteOtherSessions = db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?');
const stmtDeleteAccount = db.prepare('DELETE FROM users WHERE id = ?');

/**
 * GET /api/user/profile
 * Returns authenticated user profile, security stats, and session data
 */
router.get('/profile', requireAuth, (req, res) => {
  try {
    const user = req.user;
    const sessionCount = stmtGetActiveSessionsCount.get(user.id, Date.now());

    res.json({
      success: true,
      profile: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        created_at: user.created_at,
        updated_at: user.updated_at,
        last_login_at: user.last_login_at,
      },
      security: {
        active_sessions: sessionCount ? sessionCount.count : 1,
        two_factor_enabled: false,
        password_last_changed: user.updated_at,
      }
    });
  } catch (err) {
    console.error('Fetch profile error:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve profile data' });
  }
});

/**
 * PUT /api/user/profile
 * Update user full name
 */
router.put('/profile', requireAuth, (req, res) => {
  try {
    const { full_name } = req.body;
    if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
      return res.status(400).json({ success: false, error: 'Full name cannot be empty' });
    }

    const cleanName = full_name.trim();
    const now = new Date().toISOString();

    stmtUpdateProfile.run(cleanName, now, req.user.id);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        ...req.user,
        full_name: cleanName,
        updated_at: now,
      }
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
});

/**
 * POST /api/user/change-password
 * Change password with current password verification
 */
router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { current_password, new_password, confirm_new_password } = req.body;

    if (!current_password || !new_password || !confirm_new_password) {
      return res.status(400).json({ success: false, error: 'All password fields are required' });
    }

    if (new_password !== confirm_new_password) {
      return res.status(400).json({ success: false, error: 'New passwords do not match' });
    }

    const strengthCheck = validatePasswordStrength(new_password);
    if (!strengthCheck.valid) {
      return res.status(400).json({ success: false, error: strengthCheck.message });
    }

    // Retrieve user with password hash
    const fullUser = stmtGetUserFull.get(req.user.id);
    if (!fullUser) {
      return res.status(404).json({ success: false, error: 'User account not found' });
    }

    // Verify current password
    const isCurrentMatch = await verifyPassword(current_password, fullUser.password_hash);
    if (!isCurrentMatch) {
      return res.status(400).json({ success: false, error: 'Current password is incorrect' });
    }

    // Check if new password is identical to old password
    const isSamePassword = await verifyPassword(new_password, fullUser.password_hash);
    if (isSamePassword) {
      return res.status(400).json({ success: false, error: 'New password must be different from current password' });
    }

    // Hash new password
    const newHash = await hashPassword(new_password);
    const now = new Date().toISOString();

    stmtUpdatePassword.run(newHash, now, req.user.id);

    // Invalidate other active sessions for this user except current session
    if (req.sessionID) {
      stmtDeleteOtherSessions.run(req.user.id, req.sessionID);
    }

    res.json({
      success: true,
      message: 'Password changed successfully. Other sessions have been signed out.'
    });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
});

/**
 * DELETE /api/user/account
 * Optional premium feature: Account deletion with current password confirmation
 */
router.delete('/account', requireAuth, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password confirmation is required to delete account' });
    }

    const fullUser = stmtGetUserFull.get(req.user.id);
    const isMatch = await verifyPassword(password, fullUser.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Incorrect password confirmation' });
    }

    stmtDeleteAccount.run(req.user.id);
    req.session.destroy();

    res.json({
      success: true,
      message: 'Your AUTHENTIQ account has been permanently deleted.'
    });
  } catch (err) {
    console.error('Account deletion error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete account' });
  }
});

module.exports = router;
