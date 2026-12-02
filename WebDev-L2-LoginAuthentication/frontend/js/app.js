/**
 * AUTHENTIQ - Core Application Utility (app.js)
 * Provides global toast system, modal management, theme toggling,
 * authenticated API helpers, and password strength evaluation.
 */

const AuthentiqApp = (() => {
  // Theme Management: Enforce sophisticated light theme exclusively
  function initTheme() {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem('authentiq_theme_preference');
  }

  // Toast System
  let toastContainer = null;
  function getToastContainer() {
    if (!toastContainer) {
      toastContainer = document.querySelector('.toast-container');
      if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
      }
    }
    return toastContainer;
  }

  function showToast({ title, message, type = 'info', duration = 4000 }) {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');

    const icons = {
      success: '✓',
      error: '✕',
      info: 'ℹ'
    };

    toast.innerHTML = `
      <div style="font-weight: bold; color: var(--accent-primary); font-size: 1.1rem; line-height: 1;">${icons[type] || 'ℹ'}</div>
      <div class="toast-content">
        ${title ? `<div class="toast-title">${escapeHtml(title)}</div>` : ''}
        <div class="toast-message">${escapeHtml(message)}</div>
      </div>
      <button class="toast-close" aria-label="Close notification">&times;</button>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => removeToast(toast));

    container.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(toast);
      }, duration);
    }
    return toast;
  }

  function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px) scale(0.95)';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 200);
  }

  // HTML escaping for XSS prevention
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Modal Management
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // Setup modal close triggers
  function setupModalTriggers() {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetModal = btn.closest('.modal-overlay');
        if (targetModal) {
          targetModal.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    });
  }

  // Password Strength Evaluator
  function evaluatePasswordStrength(password) {
    if (!password) return { score: 0, label: 'Empty', meetsRequirements: false };
    let score = 0;
    const hasLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);

    if (hasLength) score += 1;
    if (hasUpper && hasLower) score += 1;
    if (hasNumber) score += 1;
    if (hasSpecial || password.length >= 12) score += 1;

    const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
    const meetsRequirements = hasLength && hasUpper && hasLower && hasNumber;

    return {
      score: Math.min(score, 4),
      label: labels[score] || 'Weak',
      meetsRequirements,
      hasLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSpecial
    };
  }

  // Universal API Request Wrapper with credentials
  async function apiRequest(endpoint, options = {}) {
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };

    const config = {
      method: options.method || 'GET',
      headers: { ...defaultHeaders, ...(options.headers || {}) },
      credentials: 'same-origin',
      ...options,
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(endpoint, config);
      const data = await response.json().catch(() => ({}));

      return {
        ok: response.ok,
        status: response.status,
        data,
      };
    } catch (err) {
      console.error('API Error:', err);
      return {
        ok: false,
        status: 0,
        data: { error: 'Unable to connect to the AUTHENTIQ server. Please verify your connection.' }
      };
    }
  }

  // Check authentication session helper
  async function checkSession() {
    const res = await apiRequest('/api/auth/me');
    if (res.ok && res.data && res.data.authenticated) {
      return res.data.user;
    }
    return null;
  }

  // Format dates elegantly
  function formatDate(isoString) {
    if (!isoString) return 'Never';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  }

  // Initialize on DOM load
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupModalTriggers();
  });

  return {
    initTheme,
    setTheme,
    showToast,
    openModal,
    closeModal,
    evaluatePasswordStrength,
    apiRequest,
    checkSession,
    formatDate,
    escapeHtml,
  };
})();

window.AuthentiqApp = AuthentiqApp;
