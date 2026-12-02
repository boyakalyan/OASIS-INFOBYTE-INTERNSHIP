/**
 * AUTHENTIQ - Authentication Forms Handler (auth.js)
 * Implements real-time input validation, password visibility toggles,
 * dynamic strength meter, and seamless asynchronous backend authentication.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Setup password visibility toggles across any form
  setupPasswordToggles();

  // Route to specific form handler based on page
  const registerForm = document.getElementById('registerForm');
  if (registerForm) initRegisterPage(registerForm);

  const loginForm = document.getElementById('loginForm');
  if (loginForm) initLoginPage(loginForm);

  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) initForgotPage(forgotForm);

  const resetForm = document.getElementById('resetForm');
  if (resetForm) initResetPage(resetForm);
});

/**
 * Password Visibility Toggle
 */
function setupPasswordToggles() {
  const toggleButtons = document.querySelectorAll('.password-toggle-btn');
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetInputId = btn.getAttribute('data-target');
      const input = document.getElementById(targetInputId);
      if (input) {
        const isPassword = input.getAttribute('type') === 'password';
        input.setAttribute('type', isPassword ? 'text' : 'password');
        btn.innerHTML = isPassword ? '👁️' : '🔒';
        btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
      }
    });
  });
}

/**
 * Helper to show field error
 */
function setFieldError(fieldId, errorMsg) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}Error`);
  if (input) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
  }
  if (errorEl) {
    errorEl.textContent = errorMsg;
    errorEl.classList.add('visible');
  }
}

function clearFieldError(fieldId) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}Error`);
  if (input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
  }
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
  }
}

function showAlert(alertId, message, type = 'error') {
  const alert = document.getElementById(alertId);
  if (!alert) return;
  alert.className = `form-alert form-alert-${type} visible`;
  alert.textContent = message;
}

function hideAlert(alertId) {
  const alert = document.getElementById(alertId);
  if (alert) {
    alert.classList.remove('visible');
    alert.textContent = '';
  }
}

/**
 * -------------------------------------------------------------
 * 1. REGISTER PAGE LOGIC
 * -------------------------------------------------------------
 */
function initRegisterPage(form) {
  const nameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const passInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');
  const termsCheckbox = document.getElementById('termsAccept');
  const submitBtn = document.getElementById('registerSubmitBtn');
  const strengthMeter = document.getElementById('strengthMeter');
  const strengthScoreText = document.getElementById('strengthScoreText');

  // Real-time password strength
  passInput.addEventListener('input', () => {
    const val = passInput.value;
    const strength = AuthentiqApp.evaluatePasswordStrength(val);
    if (strengthMeter) {
      strengthMeter.setAttribute('data-score', strength.score);
    }
    if (strengthScoreText) {
      strengthScoreText.textContent = val ? strength.label : 'Strength: Required';
    }

    if (val && !strength.meetsRequirements) {
      setFieldError('password', 'Min 8 chars, with uppercase, lowercase & number');
    } else if (val) {
      clearFieldError('password');
    }
  });

  // Real-time confirm password check
  confirmInput.addEventListener('input', () => {
    if (confirmInput.value !== passInput.value) {
      setFieldError('confirmPassword', 'Passwords do not match');
    } else {
      clearFieldError('confirmPassword');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('registerAlert');

    const full_name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passInput.value;
    const confirm_password = confirmInput.value;
    const terms_accepted = termsCheckbox.checked;

    let hasErrors = false;

    if (!full_name) {
      setFieldError('fullName', 'Full name is required');
      hasErrors = true;
    } else {
      clearFieldError('fullName');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setFieldError('email', 'Please enter a valid email address');
      hasErrors = true;
    } else {
      clearFieldError('email');
    }

    const strength = AuthentiqApp.evaluatePasswordStrength(password);
    if (!strength.meetsRequirements) {
      setFieldError('password', 'Must be at least 8 chars with uppercase, lowercase & number');
      hasErrors = true;
    } else {
      clearFieldError('password');
    }

    if (password !== confirm_password) {
      setFieldError('confirmPassword', 'Passwords do not match');
      hasErrors = true;
    } else {
      clearFieldError('confirmPassword');
    }

    if (!terms_accepted) {
      showAlert('registerAlert', 'Please accept the Terms of Service to proceed.');
      return;
    }

    if (hasErrors) return;

    // Loading state
    submitBtn.disabled = true;
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = 'Creating your account...';

    const result = await AuthentiqApp.apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        full_name,
        email,
        password,
        confirm_password,
        terms_accepted,
      }
    });

    if (result.ok && result.data.success) {
      AuthentiqApp.showToast({
        title: 'Account Created',
        message: 'Welcome to AUTHENTIQ! Redirecting to your workspace...',
        type: 'success',
      });
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);
    } else {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
      const errorMsg = (result.data && result.data.error) || 'Registration failed. Please try again.';
      showAlert('registerAlert', errorMsg);
      AuthentiqApp.showToast({
        title: 'Registration Error',
        message: errorMsg,
        type: 'error',
      });
    }
  });
}

/**
 * -------------------------------------------------------------
 * 2. LOGIN PAGE LOGIC
 * -------------------------------------------------------------
 */
function initLoginPage(form) {
  const emailInput = document.getElementById('loginEmail');
  const passInput = document.getElementById('loginPassword');
  const rememberCheckbox = document.getElementById('rememberMe');
  const submitBtn = document.getElementById('loginSubmitBtn');

  // Pre-fill remembered email if saved
  const savedEmail = localStorage.getItem('authentiq_remember_email');
  if (savedEmail && emailInput) {
    emailInput.value = savedEmail;
    if (rememberCheckbox) rememberCheckbox.checked = true;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('loginAlert');

    const email = emailInput.value.trim();
    const password = passInput.value;

    if (!email || !password) {
      showAlert('loginAlert', 'Please enter both your email address and password.');
      return;
    }

    if (rememberCheckbox && rememberCheckbox.checked) {
      localStorage.setItem('authentiq_remember_email', email);
    } else {
      localStorage.removeItem('authentiq_remember_email');
    }

    submitBtn.disabled = true;
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = 'Authenticating...';

    const result = await AuthentiqApp.apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });

    if (result.ok && result.data.success) {
      AuthentiqApp.showToast({
        title: 'Authentication Successful',
        message: `Welcome back, ${result.data.user.full_name}!`,
        type: 'success',
      });
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 800);
    } else {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
      const errorMsg = (result.data && result.data.error) || 'Invalid email or password.';
      showAlert('loginAlert', errorMsg);
      AuthentiqApp.showToast({
        title: 'Sign In Failed',
        message: errorMsg,
        type: 'error',
      });
    }
  });
}

/**
 * -------------------------------------------------------------
 * 3. FORGOT PASSWORD LOGIC
 * -------------------------------------------------------------
 */
function initForgotPage(form) {
  const emailInput = document.getElementById('forgotEmail');
  const submitBtn = document.getElementById('forgotSubmitBtn');
  const devNotice = document.getElementById('devResetNotice');
  const devLink = document.getElementById('devResetLink');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('forgotAlert');
    if (devNotice) devNotice.style.display = 'none';

    const email = emailInput.value.trim();
    if (!email) {
      showAlert('forgotAlert', 'Please enter your registered email address.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Processing Request...';

    const result = await AuthentiqApp.apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { email }
    });

    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Send Recovery Link';

    if (result.ok && result.data.success) {
      showAlert('forgotAlert', result.data.message, 'success');
      AuthentiqApp.showToast({
        title: 'Instructions Sent',
        message: result.data.message,
        type: 'success',
      });

      // If in development mode and link is provided, show link directly on screen for testing convenience
      if (result.data.devResetUrl && devNotice && devLink) {
        devLink.href = result.data.devResetUrl;
        devLink.textContent = result.data.devResetUrl;
        devNotice.style.display = 'block';
      }
    } else {
      const errorMsg = (result.data && result.data.error) || 'Failed to request password reset.';
      showAlert('forgotAlert', errorMsg);
    }
  });
}

/**
 * -------------------------------------------------------------
 * 4. RESET PASSWORD LOGIC
 * -------------------------------------------------------------
 */
function initResetPage(form) {
  const passInput = document.getElementById('resetPassword');
  const confirmInput = document.getElementById('resetConfirmPassword');
  const submitBtn = document.getElementById('resetSubmitBtn');
  const strengthMeter = document.getElementById('resetStrengthMeter');
  const strengthText = document.getElementById('resetStrengthText');

  // Extract token from URL query string
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  if (!token) {
    showAlert('resetAlert', 'Missing password reset token. Please request a new recovery link.');
    submitBtn.disabled = true;
    return;
  }

  // Real-time password strength meter
  passInput.addEventListener('input', () => {
    const val = passInput.value;
    const strength = AuthentiqApp.evaluatePasswordStrength(val);
    if (strengthMeter) strengthMeter.setAttribute('data-score', strength.score);
    if (strengthText) strengthText.textContent = val ? strength.label : 'Strength: Required';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('resetAlert');

    const password = passInput.value;
    const confirm_password = confirmInput.value;

    if (!password || !confirm_password) {
      showAlert('resetAlert', 'All password fields are required.');
      return;
    }

    if (password !== confirm_password) {
      showAlert('resetAlert', 'Passwords do not match.');
      return;
    }

    const strength = AuthentiqApp.evaluatePasswordStrength(password);
    if (!strength.meetsRequirements) {
      showAlert('resetAlert', 'Password must be at least 8 chars with uppercase, lowercase & number.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Updating Password...';

    const result = await AuthentiqApp.apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: {
        token,
        password,
        confirm_password
      }
    });

    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Update Password';

    if (result.ok && result.data.success) {
      showAlert('resetAlert', result.data.message, 'success');
      AuthentiqApp.showToast({
        title: 'Password Updated',
        message: 'Your password has been changed. Redirecting to login...',
        type: 'success',
      });
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);
    } else {
      const errorMsg = (result.data && result.data.error) || 'Failed to reset password.';
      showAlert('resetAlert', errorMsg);
      AuthentiqApp.showToast({
        title: 'Reset Failed',
        message: errorMsg,
        type: 'error',
      });
    }
  });
}
