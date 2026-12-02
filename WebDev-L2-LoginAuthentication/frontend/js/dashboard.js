/**
 * AUTHENTIQ - Dashboard Controller (dashboard.js)
 * Loads real authenticated backend user data, displays account overview,
 * handles fast logout, and connects quick action triggers.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Check active session; if unauthenticated, redirect to login
  const user = await AuthentiqApp.checkSession();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  // Populate user data in the DOM
  populateDashboard(user);

  // Fetch full profile and security statistics
  fetchDashboardMetrics();

  // Setup logout buttons
  setupLogout();
});

function populateDashboard(user) {
  const greetingEl = document.getElementById('userGreeting');
  const nameDisplayEl = document.getElementById('dashUserName');
  const emailDisplayEl = document.getElementById('dashUserEmail');
  const avatarInitialsEl = document.getElementById('dashAvatarInitials');
  const headerAvatarEl = document.getElementById('headerAvatar');
  const headerNameEl = document.getElementById('headerUserName');
  const accountCreatedEl = document.getElementById('dashAccountCreated');
  const lastLoginEl = document.getElementById('dashLastLogin');
  const todayDateEl = document.getElementById('dashTodayDate');

  // Personalized greeting based on time of day
  const hour = new Date().getHours();
  let timeOfDay = 'Good morning';
  if (hour >= 12 && hour < 17) timeOfDay = 'Good afternoon';
  else if (hour >= 17) timeOfDay = 'Good evening';

  if (greetingEl) greetingEl.textContent = `${timeOfDay}, ${user.full_name.split(' ')[0]}`;
  if (nameDisplayEl) nameDisplayEl.textContent = user.full_name;
  if (emailDisplayEl) emailDisplayEl.textContent = user.email;

  // Initials
  const initials = user.full_name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0].toUpperCase())
    .slice(0, 2)
    .join('');

  if (avatarInitialsEl) avatarInitialsEl.textContent = initials || 'AQ';
  if (headerAvatarEl) headerAvatarEl.textContent = initials || 'AQ';
  if (headerNameEl) headerNameEl.textContent = user.full_name;

  if (accountCreatedEl) accountCreatedEl.textContent = AuthentiqApp.formatDate(user.created_at);
  if (lastLoginEl) lastLoginEl.textContent = AuthentiqApp.formatDate(user.last_login_at);

  if (todayDateEl) {
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    todayDateEl.textContent = today;
  }
}

async function fetchDashboardMetrics() {
  const result = await AuthentiqApp.apiRequest('/api/user/profile');
  if (result.ok && result.data && result.data.success) {
    const { security, profile } = result.data;
    const sessionCountEl = document.getElementById('activeSessionsCount');
    if (sessionCountEl) sessionCountEl.textContent = security.active_sessions || 1;

    const securityScoreEl = document.getElementById('securityPostureScore');
    if (securityScoreEl) securityScoreEl.textContent = 'High';

    const lastPassUpdateEl = document.getElementById('lastPasswordChange');
    if (lastPassUpdateEl) {
      lastPassUpdateEl.textContent = AuthentiqApp.formatDate(profile.updated_at);
    }
  }
}

function setupLogout() {
  const logoutBtns = document.querySelectorAll('.logout-trigger');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const res = await AuthentiqApp.apiRequest('/api/auth/logout', { method: 'POST' });
      AuthentiqApp.showToast({
        title: 'Signed Out',
        message: 'You have been securely signed out of AUTHENTIQ.',
        type: 'info'
      });
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 500);
    });
  });
}
