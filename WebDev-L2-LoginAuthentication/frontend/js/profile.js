/**
 * AUTHENTIQ - Profile Management Controller (profile.js)
 * Allows authenticated users to view/edit their full name,
 * update password with current-password verification, and view security records.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await AuthentiqApp.checkSession();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  loadProfileData();
  setupProfileForm();
  setupPasswordForm();
  setupAccountDeletion();
});

async function loadProfileData() {
  const res = await AuthentiqApp.apiRequest('/api/user/profile');
  if (res.ok && res.data.success) {
    const { profile, security } = res.data;

    const nameInput = document.getElementById('profileFullName');
    const emailDisplay = document.getElementById('profileEmailDisplay');
    const memberSince = document.getElementById('profileMemberSince');
    const lastLogin = document.getElementById('profileLastLogin');
    const avatarInitials = document.getElementById('profileAvatar');
    const headerAvatar = document.getElementById('headerAvatar');
    const headerName = document.getElementById('headerUserName');

    if (nameInput) nameInput.value = profile.full_name;
    if (emailDisplay) emailDisplay.value = profile.email;
    if (memberSince) memberSince.textContent = AuthentiqApp.formatDate(profile.created_at);
    if (lastLogin) lastLogin.textContent = AuthentiqApp.formatDate(profile.last_login_at);

    const initials = profile.full_name
      .split(' ')
      .map(n => n[0].toUpperCase())
      .slice(0, 2)
      .join('');

    if (avatarInitials) avatarInitials.textContent = initials;
    if (headerAvatar) headerAvatar.textContent = initials;
    if (headerName) headerName.textContent = profile.full_name;
  }
}

function setupProfileForm() {
  const form = document.getElementById('profileDetailsForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('profileFullName');
    const submitBtn = document.getElementById('updateProfileBtn');
    const full_name = nameInput.value.trim();

    if (!full_name) {
      AuthentiqApp.showToast({
        title: 'Validation Error',
        message: 'Full name cannot be empty',
        type: 'error'
      });
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving Changes...';

    const res = await AuthentiqApp.apiRequest('/api/user/profile', {
      method: 'PUT',
      body: { full_name }
    });

    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Changes';

    if (res.ok && res.data.success) {
      AuthentiqApp.showToast({
        title: 'Profile Updated',
        message: 'Your profile information has been saved.',
        type: 'success'
      });
      loadProfileData();
    } else {
      AuthentiqApp.showToast({
        title: 'Update Failed',
        message: (res.data && res.data.error) || 'Failed to update profile.',
        type: 'error'
      });
    }
  });
}

function setupPasswordForm() {
  const form = document.getElementById('changePasswordForm');
  if (!form) return;

  const currentPassInput = document.getElementById('currentPassword');
  const newPassInput = document.getElementById('newPassword');
  const confirmPassInput = document.getElementById('confirmNewPassword');
  const submitBtn = document.getElementById('changePassBtn');
  const strengthMeter = document.getElementById('newPassStrengthMeter');
  const strengthText = document.getElementById('newPassStrengthText');

  newPassInput.addEventListener('input', () => {
    const val = newPassInput.value;
    const strength = AuthentiqApp.evaluatePasswordStrength(val);
    if (strengthMeter) strengthMeter.setAttribute('data-score', strength.score);
    if (strengthText) strengthText.textContent = val ? strength.label : 'Strength: Required';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const current_password = currentPassInput.value;
    const new_password = newPassInput.value;
    const confirm_new_password = confirmPassInput.value;

    if (!current_password || !new_password || !confirm_new_password) {
      AuthentiqApp.showToast({
        title: 'Error',
        message: 'All password fields are required.',
        type: 'error'
      });
      return;
    }

    if (new_password !== confirm_new_password) {
      AuthentiqApp.showToast({
        title: 'Error',
        message: 'New passwords do not match.',
        type: 'error'
      });
      return;
    }

    const strength = AuthentiqApp.evaluatePasswordStrength(new_password);
    if (!strength.meetsRequirements) {
      AuthentiqApp.showToast({
        title: 'Weak Password',
        message: 'New password must have min 8 chars with uppercase, lowercase & number.',
        type: 'error'
      });
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Updating Password...';

    const res = await AuthentiqApp.apiRequest('/api/user/change-password', {
      method: 'POST',
      body: {
        current_password,
        new_password,
        confirm_new_password,
      }
    });

    submitBtn.disabled = false;
    submitBtn.textContent = 'Update Password';

    if (res.ok && res.data.success) {
      form.reset();
      if (strengthMeter) strengthMeter.setAttribute('data-score', '0');
      if (strengthText) strengthText.textContent = '';
      AuthentiqApp.showToast({
        title: 'Success',
        message: res.data.message || 'Password changed successfully.',
        type: 'success'
      });
    } else {
      AuthentiqApp.showToast({
        title: 'Password Change Failed',
        message: (res.data && res.data.error) || 'Failed to update password.',
        type: 'error'
      });
    }
  });
}

function setupAccountDeletion() {
  const deleteBtn = document.getElementById('confirmDeleteAccountBtn');
  if (!deleteBtn) return;

  deleteBtn.addEventListener('click', async () => {
    const passwordInput = document.getElementById('deleteAccountPassword');
    const password = passwordInput.value;

    if (!password) {
      AuthentiqApp.showToast({
        title: 'Password Required',
        message: 'Please enter your password to confirm account deletion.',
        type: 'error'
      });
      return;
    }

    const res = await AuthentiqApp.apiRequest('/api/user/account', {
      method: 'DELETE',
      body: { password }
    });

    if (res.ok && res.data.success) {
      AuthentiqApp.showToast({
        title: 'Account Deleted',
        message: 'Your account has been permanently removed.',
        type: 'info'
      });
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    } else {
      AuthentiqApp.showToast({
        title: 'Deletion Failed',
        message: (res.data && res.data.error) || 'Incorrect password.',
        type: 'error'
      });
    }
  });
}
