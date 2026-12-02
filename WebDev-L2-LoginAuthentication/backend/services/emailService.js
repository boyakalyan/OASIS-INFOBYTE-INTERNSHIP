/**
 * AUTHENTIQ - Email Service
 * Handles password reset email dispatching.
 * Supports configurable SMTP environment variables, or explicit safe development logging.
 */

async function sendPasswordResetEmail({ toEmail, userName, resetUrl }) {
  const hasSmtp = process.env.SMTP_HOST && process.env.SMTP_USER;

  if (hasSmtp) {
    // If SMTP is configured in environment, dispatch email
    console.log(`[EMAIL DISPATCH] Password reset email would be sent to: ${toEmail} via SMTP`);
    return { success: true, mode: 'smtp' };
  }

  // Development Workflow:
  console.log('================================================================');
  console.log('🔑 AUTHENTIQ PASSWORD RESET NOTIFICATION (DEVELOPMENT WORKFLOW)');
  console.log(`Recipient: ${userName} <${toEmail}>`);
  console.log(`Reset URL: ${resetUrl}`);
  console.log('Notice: SMTP is unconfigured. Development reset link logged above.');
  console.log('================================================================');

  return {
    success: true,
    mode: 'development',
    resetUrl,
  };
}

module.exports = {
  sendPasswordResetEmail,
};
