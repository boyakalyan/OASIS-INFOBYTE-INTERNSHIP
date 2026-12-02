/**
 * TASKFLOW — Personal Productivity Web Application
 * Vanilla JavaScript (ES6+), Modular IIFE, LocalStorage Persistence
 */
(function () {
  'use strict';

  /* ─── CONSTANTS & STORAGE KEYS ──────────────────────────────── */
  const STORAGE_TASKS_KEY = 'taskflow_tasks_v1';
  const STORAGE_PREFS_KEY = 'taskflow_prefs_v1';
  const CATEGORIES = ['Personal', 'Study', 'Work', 'Projects', 'Other'];
  const PRIORITIES = { HIGH: 3, MEDIUM: 2, LOW: 1 };

  /* ─── APPLICATION STATE ─────────────────────────────────────── */
  const state = {
    tasks: [],
    prefs: {
      theme: 'dark',
    },
    activeView: 'dashboard',
    searchQuery: '',
    filters: {
      category: 'all',
      priority: 'all',
      status: 'all',
    },
    sortBy: 'newest',
    pendingDeleteId: null,
    isSubmitting: false,
  };

  /* ─── DOM REFERENCES ────────────────────────────────────────── */
  const $ = (id) => document.getElementById(id);

  const dom = {
    sidebar: $('sidebar'),
    sidebarBackdrop: $('sidebarBackdrop'),
    menuToggleBtn: $('menuToggleBtn'),
    sidebarCloseBtn: $('sidebarCloseBtn'),
    brandLink: $('brandLink'),
    navItems: Array.from(document.querySelectorAll('.nav-item[data-view]')),

    currentDateText: $('currentDateText'),
    searchInput: $('searchInput'),
    clearSearchBtn: $('clearSearchBtn'),
    notificationBtn: $('notificationBtn'),
    notifDot: $('notifDot'),
    notifPopover: $('notifPopover'),
    notifCountLabel: $('notifCountLabel'),
    notifList: $('notifList'),
    addTaskBtn: $('addTaskBtn'),

    dashboardSection: $('dashboardSection'),
    categoriesSection: $('categoriesSection'),
    settingsSection: $('settingsSection'),
    tasksWorkspace: $('tasksWorkspace'),

    statTotal: $('statTotal'),
    statCompleted: $('statCompleted'),
    statPending: $('statPending'),
    statOverdue: $('statOverdue'),
    statCards: Array.from(document.querySelectorAll('.stat-card[data-stat-filter]')),

    progressDetail: $('progressDetail'),
    progressPercent: $('progressPercent'),
    progressBarFill: $('progressBarFill'),
    mainProgressBar: $('mainProgressBar'),
    sidebarPercent: $('sidebarPercent'),
    sidebarProgressFill: $('sidebarProgressFill'),

    upcomingPreviewList: $('upcomingPreviewList'),
    viewAllUpcomingBtn: $('viewAllUpcomingBtn'),
    categoryCardsGrid: $('categoryCardsGrid'),

    badgeAll: $('badgeAll'),
    badgeToday: $('badgeToday'),
    badgeUpcoming: $('badgeUpcoming'),
    badgeCompleted: $('badgeCompleted'),
    badgeImportant: $('badgeImportant'),

    currentViewTitle: $('currentViewTitle'),
    visibleCountPill: $('visibleCountPill'),
    filterCategory: $('filterCategory'),
    filterPriority: $('filterPriority'),
    filterStatus: $('filterStatus'),
    sortBy: $('sortBy'),
    resetFiltersBtn: $('resetFiltersBtn'),
    taskListContainer: $('taskListContainer'),

    taskModal: $('taskModal'),
    taskModalTitle: $('taskModalTitle'),
    closeTaskModalBtn: $('closeTaskModalBtn'),
    cancelTaskModalBtn: $('cancelTaskModalBtn'),
    taskForm: $('taskForm'),
    taskIdInput: $('taskIdInput'),
    taskTitleInput: $('taskTitleInput'),
    titleErrorMsg: $('titleErrorMsg'),
    taskDescInput: $('taskDescInput'),
    taskDueDateInput: $('taskDueDateInput'),
    taskReminderInput: $('taskReminderInput'),
    taskPriorityInput: $('taskPriorityInput'),
    taskCategoryInput: $('taskCategoryInput'),
    saveTaskBtn: $('saveTaskBtn'),

    confirmModal: $('confirmModal'),
    closeConfirmModalBtn: $('closeConfirmModalBtn'),
    cancelDeleteBtn: $('cancelDeleteBtn'),
    confirmDeleteBtn: $('confirmDeleteBtn'),
    confirmTaskName: $('confirmTaskName'),

    themeToggleBtn: $('themeToggleBtn'),
    themeToggleLabel: $('themeToggleLabel'),
    exportJsonBtn: $('exportJsonBtn'),
    importJsonBtn: $('importJsonBtn'),
    importJsonInput: $('importJsonInput'),
    loadSamplesBtn: $('loadSamplesBtn'),
    clearCompletedBtn: $('clearCompletedBtn'),

    toastContainer: $('toastContainer'),
  };

  /* ─── DATE UTILITIES (LOCAL TIMEZONE) ───────────────────────── */
  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(baseISO, days) {
    const [y, m, d] = baseISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    const today = getTodayISO();
    if (isoDate === today) return 'Today';
    if (isoDate === addDaysISO(today, 1)) return 'Tomorrow';
    if (isoDate === addDaysISO(today, -1)) return 'Yesterday';

    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: dt.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  }

  function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;
    return task.dueDate < getTodayISO();
  }

  function isDueToday(task) {
    if (!task.dueDate || task.completed) return false;
    return task.dueDate === getTodayISO();
  }

  function isUpcoming(task) {
    if (!task.dueDate || task.completed) return false;
    return task.dueDate > getTodayISO();
  }

  /* ─── SAFE STORAGE ──────────────────────────────────────────── */
  function sanitizeTask(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;
    const priority = ['HIGH', 'MEDIUM', 'LOW'].includes(raw.priority) ? raw.priority : 'MEDIUM';
    const category = CATEGORIES.includes(raw.category) ? raw.category : 'Other';
    const dueDate = typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate) ? raw.dueDate : '';
    const reminder = typeof raw.reminder === 'string' ? raw.reminder : '';

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generateId(),
      title: title.slice(0, 120),
      description: typeof raw.description === 'string' ? raw.description.slice(0, 500) : '',
      dueDate,
      reminder,
      priority,
      category,
      completed: Boolean(raw.completed),
      createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    };
  }

  function loadFromStorage() {
    try {
      const rawTasks = localStorage.getItem(STORAGE_TASKS_KEY);
      if (rawTasks) {
        const parsed = JSON.parse(rawTasks);
        if (Array.isArray(parsed)) {
          state.tasks = parsed.map(sanitizeTask).filter(Boolean);
        }
      }
    } catch {
      state.tasks = [];
    }

    try {
      const rawPrefs = localStorage.getItem(STORAGE_PREFS_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs);
        if (parsed && (parsed.theme === 'dark' || parsed.theme === 'light')) {
          state.prefs.theme = parsed.theme;
        }
      }
    } catch {
      state.prefs = { theme: 'dark' };
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(state.tasks));
    } catch {
      showToast('Unable to save tasks to browser storage.', 'danger');
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(state.prefs));
    } catch {
      // Ignore storage quota errors on preferences
    }
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'tf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* ─── ESCAPE HTML ───────────────────────────────────────────── */
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ─── TOAST NOTIFICATIONS ───────────────────────────────────── */
  function showToast(message, variant = 'info') {
    while (dom.toastContainer.children.length >= 3) {
      dom.toastContainer.firstElementChild.remove();
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  /* ─── THEME MANAGEMENT ──────────────────────────────────────── */
  function applyTheme() {
    const theme = state.prefs.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const isLight = theme === 'light';
    dom.themeToggleBtn.setAttribute('aria-pressed', String(isLight));
    dom.themeToggleLabel.textContent = isLight ? 'Switch to Dark Theme' : 'Switch to Light Theme';
  }

  function toggleTheme() {
    state.prefs.theme = state.prefs.theme === 'dark' ? 'light' : 'dark';
    savePrefs();
    applyTheme();
    showToast(`Switched to ${state.prefs.theme} theme.`, 'success');
  }

  /* ─── FILTERING & SORTING ───────────────────────────────────── */
  function getFilteredAndSortedTasks() {
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.tasks.filter((task) => {
      // View-level scoping
      if (state.activeView === 'today' && !isDueToday(task)) return false;
      if (state.activeView === 'upcoming' && !isUpcoming(task)) return false;
      if (state.activeView === 'completed' && !task.completed) return false;
      if (state.activeView === 'important' && (task.priority !== 'HIGH' || task.completed)) return false;

      // Search query
      if (q) {
        const hay = `${task.title} ${task.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      // Dropdown filters
      if (state.filters.category !== 'all' && task.category !== state.filters.category) return false;
      if (state.filters.priority !== 'all' && task.priority !== state.filters.priority) return false;

      const sf = state.filters.status;
      if (sf === 'pending' && task.completed) return false;
      if (sf === 'completed' && !task.completed) return false;
      if (sf === 'today' && !isDueToday(task)) return false;
      if (sf === 'upcoming' && !isUpcoming(task)) return false;
      if (sf === 'overdue' && !isOverdue(task)) return false;

      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'dueDate') {
        if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return PRIORITIES[b.priority] - PRIORITIES[a.priority];
      }
      if (state.sortBy === 'priority') {
        const diff = PRIORITIES[b.priority] - PRIORITIES[a.priority];
        if (diff !== 0) return diff;
        return b.createdAt - a.createdAt;
      }
      return b.createdAt - a.createdAt;
    });

    return filtered;
  }

  /* ─── RENDERING ─────────────────────────────────────────────── */
  function renderHeaderDate() {
    const now = new Date();
    dom.currentDateText.textContent = now.toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function renderStatsAndBadges() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const overdue = state.tasks.filter(isOverdue).length;
    const todayCount = state.tasks.filter(isDueToday).length;
    const upcomingCount = state.tasks.filter(isUpcoming).length;
    const importantCount = state.tasks.filter((t) => t.priority === 'HIGH' && !t.completed).length;

    dom.statTotal.textContent = String(total);
    dom.statCompleted.textContent = String(completed);
    dom.statPending.textContent = String(pending);
    dom.statOverdue.textContent = String(overdue);

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    dom.progressPercent.textContent = `${pct}%`;
    dom.progressDetail.textContent = `${completed} of ${total} task${total === 1 ? '' : 's'} completed`;
    dom.progressBarFill.style.width = `${pct}%`;
    dom.mainProgressBar.setAttribute('aria-valuenow', String(pct));
    dom.sidebarPercent.textContent = `${pct}%`;
    dom.sidebarProgressFill.style.width = `${pct}%`;

    dom.badgeAll.textContent = String(total);
    dom.badgeToday.textContent = String(todayCount);
    dom.badgeUpcoming.textContent = String(upcomingCount);
    dom.badgeCompleted.textContent = String(completed);
    dom.badgeImportant.textContent = String(importantCount);
  }

  function renderUpcomingPreview() {
    const today = getTodayISO();
    const horizon = addDaysISO(today, 7);
    const items = state.tasks
      .filter((t) => !t.completed && t.dueDate && t.dueDate <= horizon)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);

    if (!items.length) {
      dom.upcomingPreviewList.innerHTML = '<p class="upcoming-empty">No tasks due within the next 7 days.</p>';
      return;
    }

    dom.upcomingPreviewList.innerHTML = items
      .map((t) => {
        const overdue = isOverdue(t);
        const dueToday = isDueToday(t);
        const cls = overdue ? 'is-overdue' : dueToday ? 'is-today' : '';
        const label = overdue ? `Overdue · ${formatDisplayDate(t.dueDate)}` : formatDisplayDate(t.dueDate);
        return `
          <div class="upcoming-mini-item">
            <span class="upcoming-mini-title">${escapeHTML(t.title)}</span>
            <span class="due-badge ${cls}">${escapeHTML(label)}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderNotifications() {
    const alerts = state.tasks
      .filter((t) => !t.completed && (isOverdue(t) || isDueToday(t) || t.reminder))
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

    dom.notifCountLabel.textContent = `${alerts.length} alert${alerts.length === 1 ? '' : 's'}`;
    dom.notifDot.classList.toggle('hidden', alerts.length === 0);

    if (!alerts.length) {
      dom.notifList.innerHTML = '<div class="notif-empty">You are all caught up. No pending alerts.</div>';
      return;
    }

    dom.notifList.innerHTML = alerts
      .slice(0, 6)
      .map((t) => {
        const overdue = isOverdue(t);
        const metaParts = [];
        if (overdue) metaParts.push(`Overdue (${formatDisplayDate(t.dueDate)})`);
        else if (isDueToday(t)) metaParts.push('Due Today');
        else if (t.dueDate) metaParts.push(`Due ${formatDisplayDate(t.dueDate)}`);
        if (t.reminder) metaParts.push(`Reminder ${t.reminder}`);

        return `
          <div class="notif-item">
            <strong>${escapeHTML(t.title)}</strong>
            <span class="notif-item-meta ${overdue ? 'is-overdue' : ''}">${escapeHTML(metaParts.join(' · '))}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderCategoriesSection() {
    dom.categoryCardsGrid.innerHTML = CATEGORIES.map((cat) => {
      const total = state.tasks.filter((t) => t.category === cat).length;
      const pending = state.tasks.filter((t) => t.category === cat && !t.completed).length;
      const selected = state.filters.category === cat ? 'selected' : '';
      return `
        <button class="category-card ${selected}" data-cat-pick="${escapeHTML(cat)}">
          <div class="category-card-name">${escapeHTML(cat)}</div>
          <div class="category-card-stats">${pending} pending · ${total} total</div>
        </button>
      `;
    }).join('');
  }

  function renderTaskList() {
    const tasks = getFilteredAndSortedTasks();
    dom.visibleCountPill.textContent = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`;

    const hasActiveFilters =
      state.searchQuery.trim() !== '' ||
      state.filters.category !== 'all' ||
      state.filters.priority !== 'all' ||
      state.filters.status !== 'all';
    dom.resetFiltersBtn.classList.toggle('hidden', !hasActiveFilters);

    if (!tasks.length) {
      const isFilteredEmpty = state.tasks.length > 0;
      dom.taskListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 11l3 3L22 4"></path>
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
            </svg>
          </div>
          <h3 class="empty-title">${isFilteredEmpty ? 'No matching tasks' : 'Your workspace is clear'}</h3>
          <p class="empty-desc">
            ${
              isFilteredEmpty
                ? 'No tasks match your current search or filter criteria. Try adjusting or resetting your filters.'
                : 'Create your first task to start organizing your day, tracking priorities, and hitting your goals.'
            }
          </p>
          <div class="empty-actions">
            ${
              isFilteredEmpty
                ? '<button class="btn btn-secondary" data-action="reset-filters">Reset Filters</button>'
                : '<button class="btn btn-primary" data-action="open-add">+ Add Task</button>'
            }
          </div>
        </div>
      `;
      return;
    }

    dom.taskListContainer.innerHTML = tasks
      .map((task) => {
        const overdue = isOverdue(task);
        const dueToday = isDueToday(task);
        const priorityClass = `priority-${task.priority.toLowerCase()}`;
        const dueClass = overdue ? 'is-overdue' : dueToday ? 'is-today' : '';
        const dueText = task.dueDate
          ? `${overdue ? 'Overdue · ' : ''}${formatDisplayDate(task.dueDate)}`
          : '';

        return `
          <article class="task-card ${task.completed ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}" data-task-id="${escapeHTML(task.id)}" role="listitem">
            <div class="task-left">
              <button
                class="task-check-btn ${task.completed ? 'checked' : ''}"
                data-action="toggle-complete"
                aria-label="${task.completed ? 'Restore task to pending' : 'Mark task as completed'}"
                aria-pressed="${task.completed}"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </button>

              <div class="task-body">
                <div class="task-title-row">
                  <span class="task-title">${escapeHTML(task.title)}</span>
                </div>
                ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
                <div class="task-meta">
                  <span class="badge ${priorityClass}">${escapeHTML(task.priority)}</span>
                  <span class="badge category-badge">${escapeHTML(task.category)}</span>
                  ${
                    dueText
                      ? `<span class="due-badge ${dueClass}">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="18" rx="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                          </svg>
                          ${escapeHTML(dueText)}
                        </span>`
                      : ''
                  }
                  ${
                    task.reminder
                      ? `<span class="due-badge">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="9"></circle>
                            <polyline points="12 7 12 12 15 14"></polyline>
                          </svg>
                          ${escapeHTML(task.reminder)}
                        </span>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <div class="task-actions">
              <button class="task-action-btn" data-action="edit-task" aria-label="Edit task ${escapeHTML(task.title)}" title="Edit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button class="task-action-btn delete-btn" data-action="delete-task" aria-label="Delete task ${escapeHTML(task.title)}" title="Delete">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderViewVisibility() {
    const viewTitles = {
      dashboard: 'All Tasks',
      all: 'My Tasks',
      today: 'Due Today',
      upcoming: 'Upcoming Tasks',
      completed: 'Completed Tasks',
      important: 'Important (High Priority)',
      categories: 'Category Tasks',
      settings: 'Settings',
    };

    dom.currentViewTitle.textContent = viewTitles[state.activeView] || 'Tasks';

    dom.dashboardSection.classList.toggle('hidden', state.activeView !== 'dashboard');
    dom.categoriesSection.classList.toggle('hidden', state.activeView !== 'categories');
    dom.settingsSection.classList.toggle('hidden', state.activeView !== 'settings');
    dom.tasksWorkspace.classList.toggle('hidden', state.activeView === 'settings');

    dom.navItems.forEach((btn) => {
      const isActive = btn.dataset.view === state.activeView;
      btn.classList.toggle('active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function renderAll() {
    renderViewVisibility();
    renderStatsAndBadges();
    renderUpcomingPreview();
    renderNotifications();
    if (state.activeView === 'categories') {
      renderCategoriesSection();
    }
    if (state.activeView !== 'settings') {
      renderTaskList();
    }
  }

  /* ─── VIEW & FILTER ACTIONS ─────────────────────────────────── */
  function setActiveView(view) {
    state.activeView = view;
    closeMobileSidebar();
    renderAll();
  }

  function resetFilters() {
    state.searchQuery = '';
    state.filters.category = 'all';
    state.filters.priority = 'all';
    state.filters.status = 'all';
    dom.searchInput.value = '';
    dom.clearSearchBtn.classList.add('hidden');
    dom.filterCategory.value = 'all';
    dom.filterPriority.value = 'all';
    dom.filterStatus.value = 'all';
    renderAll();
  }

  /* ─── MOBILE SIDEBAR ────────────────────────────────────────── */
  function openMobileSidebar() {
    dom.sidebar.classList.add('open');
    dom.sidebarBackdrop.classList.add('visible');
    dom.menuToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarBackdrop.classList.remove('visible');
    dom.menuToggleBtn.setAttribute('aria-expanded', 'false');
  }

  /* ─── TASK MODAL (ADD / EDIT) ───────────────────────────────── */
  function openTaskModal(taskToEdit = null) {
    dom.titleErrorMsg.classList.add('hidden');
    dom.titleErrorMsg.textContent = '';
    dom.taskTitleInput.classList.remove('is-invalid');
    state.isSubmitting = false;
    dom.saveTaskBtn.disabled = false;

    if (taskToEdit) {
      dom.taskModalTitle.textContent = 'Edit Task';
      dom.saveTaskBtn.textContent = 'Save Changes';
      dom.taskIdInput.value = taskToEdit.id;
      dom.taskTitleInput.value = taskToEdit.title;
      dom.taskDescInput.value = taskToEdit.description;
      dom.taskDueDateInput.value = taskToEdit.dueDate;
      dom.taskReminderInput.value = taskToEdit.reminder;
      dom.taskPriorityInput.value = taskToEdit.priority;
      dom.taskCategoryInput.value = taskToEdit.category;
    } else {
      dom.taskModalTitle.textContent = 'Add New Task';
      dom.saveTaskBtn.textContent = 'Save Task';
      dom.taskForm.reset();
      dom.taskIdInput.value = '';
      dom.taskPriorityInput.value = 'MEDIUM';
      dom.taskCategoryInput.value =
        state.filters.category !== 'all' ? state.filters.category : 'Personal';
      if (state.activeView === 'today') {
        dom.taskDueDateInput.value = getTodayISO();
      }
    }

    dom.taskModal.classList.remove('hidden');
    setTimeout(() => dom.taskTitleInput.focus(), 20);
  }

  function closeTaskModal() {
    dom.taskModal.classList.add('hidden');
    state.isSubmitting = false;
    dom.saveTaskBtn.disabled = false;
  }

  function handleTaskFormSubmit(e) {
    e.preventDefault();
    if (state.isSubmitting) return;

    const title = dom.taskTitleInput.value.trim();
    if (!title) {
      dom.titleErrorMsg.textContent = 'Please enter a task title before saving.';
      dom.titleErrorMsg.classList.remove('hidden');
      dom.taskTitleInput.classList.add('is-invalid');
      dom.taskTitleInput.focus();
      return;
    }

    state.isSubmitting = true;
    dom.saveTaskBtn.disabled = true;

    const id = dom.taskIdInput.value;
    const payload = {
      title: title.slice(0, 120),
      description: dom.taskDescInput.value.trim().slice(0, 500),
      dueDate: dom.taskDueDateInput.value,
      reminder: dom.taskReminderInput.value,
      priority: dom.taskPriorityInput.value,
      category: dom.taskCategoryInput.value,
    };

    if (id) {
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx !== -1) {
        state.tasks[idx] = {
          ...state.tasks[idx],
          ...payload,
          updatedAt: Date.now(),
        };
        saveTasks();
        closeTaskModal();
        renderAll();
        showToast('Task updated successfully.', 'success');
        return;
      }
    }

    const newTask = {
      id: generateId(),
      ...payload,
      completed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    state.tasks.unshift(newTask);
    saveTasks();
    closeTaskModal();
    renderAll();
    showToast('Task added to workspace.', 'success');
  }

  /* ─── DELETE CONFIRMATION MODAL ─────────────────────────────── */
  function openConfirmDelete(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    state.pendingDeleteId = taskId;
    dom.confirmTaskName.textContent = `"${task.title}"`;
    dom.confirmModal.classList.remove('hidden');
    setTimeout(() => dom.confirmDeleteBtn.focus(), 20);
  }

  function closeConfirmDelete() {
    state.pendingDeleteId = null;
    dom.confirmModal.classList.add('hidden');
  }

  function executeDelete() {
    if (!state.pendingDeleteId) return;
    state.tasks = state.tasks.filter((t) => t.id !== state.pendingDeleteId);
    saveTasks();
    closeConfirmDelete();
    renderAll();
    showToast('Task deleted.', 'info');
  }

  /* ─── TASK ACTIONS ──────────────────────────────────────────── */
  function toggleTaskCompletion(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.completed = !task.completed;
    task.updatedAt = Date.now();
    saveTasks();
    renderAll();
    showToast(
      task.completed ? 'Task marked as completed.' : 'Task restored to pending.',
      'success'
    );
  }

  /* ─── IMPORT / EXPORT / SAMPLES ─────────────────────────────── */
  function exportTasksJSON() {
    const data = JSON.stringify(state.tasks, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Tasks exported as JSON.', 'success');
  }

  function handleImportJSON(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        const imported = parsed.map(sanitizeTask).filter(Boolean);
        state.tasks = imported;
        saveTasks();
        renderAll();
        showToast(`Imported ${imported.length} task(s).`, 'success');
      } catch {
        showToast('Invalid JSON file. Could not import tasks.', 'danger');
      } finally {
        dom.importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  }

  function loadSampleTasks() {
    const today = getTodayISO();
    const samples = [
      {
        id: generateId(),
        title: 'Finalize product roadmap presentation',
        description: 'Align Q4 engineering milestones with design review feedback.',
        dueDate: today,
        reminder: '10:30',
        priority: 'HIGH',
        category: 'Work',
        completed: false,
        createdAt: Date.now() - 4000,
        updatedAt: Date.now(),
      },
      {
        id: generateId(),
        title: 'Review distributed systems notes',
        description: 'Focus on Raft consensus and replication logs.',
        dueDate: addDaysISO(today, 2),
        reminder: '',
        priority: 'MEDIUM',
        category: 'Study',
        completed: false,
        createdAt: Date.now() - 3000,
        updatedAt: Date.now(),
      },
      {
        id: generateId(),
        title: 'Submit monthly expense report',
        description: 'Attach travel receipts before billing cutoff.',
        dueDate: addDaysISO(today, -1),
        reminder: '',
        priority: 'HIGH',
        category: 'Personal',
        completed: false,
        createdAt: Date.now() - 2000,
        updatedAt: Date.now(),
      },
      {
        id: generateId(),
        title: 'Refactor TASKFLOW CSS tokens',
        description: 'Verify contrast ratios across dark and light themes.',
        dueDate: addDaysISO(today, 4),
        reminder: '',
        priority: 'LOW',
        category: 'Projects',
        completed: true,
        createdAt: Date.now() - 1000,
        updatedAt: Date.now(),
      },
    ];
    state.tasks = samples;
    saveTasks();
    setActiveView('dashboard');
    showToast('Sample tasks loaded.', 'success');
  }

  function clearCompletedTasks() {
    const before = state.tasks.length;
    state.tasks = state.tasks.filter((t) => !t.completed);
    const removed = before - state.tasks.length;
    saveTasks();
    renderAll();
    showToast(
      removed > 0 ? `Cleared ${removed} completed task(s).` : 'No completed tasks to clear.',
      'info'
    );
  }

  /* ─── EVENT LISTENERS ───────────────────────────────────────── */
  function bindEvents() {
    // Sidebar navigation
    dom.navItems.forEach((btn) => {
      btn.addEventListener('click', () => setActiveView(btn.dataset.view));
    });
    dom.brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      setActiveView('dashboard');
    });

    // Mobile sidebar drawer
    dom.menuToggleBtn.addEventListener('click', openMobileSidebar);
    dom.sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Search
    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      dom.clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
      renderTaskList();
    });
    dom.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.clearSearchBtn.classList.add('hidden');
      renderTaskList();
      dom.searchInput.focus();
    });

    // Notifications popover
    dom.notificationBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dom.notifPopover.classList.contains('hidden');
      dom.notifPopover.classList.toggle('hidden', !willOpen);
      dom.notificationBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', (e) => {
      if (
        !dom.notifPopover.classList.contains('hidden') &&
        !dom.notifPopover.contains(e.target) &&
        !dom.notificationBtn.contains(e.target)
      ) {
        dom.notifPopover.classList.add('hidden');
        dom.notificationBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Stat cards quick filter
    dom.statCards.forEach((card) => {
      card.addEventListener('click', () => {
        const sf = card.dataset.statFilter;
        state.filters.status = sf === 'all' ? 'all' : sf;
        dom.filterStatus.value = state.filters.status;
        renderTaskList();
      });
    });

    dom.viewAllUpcomingBtn.addEventListener('click', () => setActiveView('upcoming'));

    // Category cards delegation
    dom.categoryCardsGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-cat-pick]');
      if (!card) return;
      const cat = card.dataset.catPick;
      state.filters.category = state.filters.category === cat ? 'all' : cat;
      dom.filterCategory.value = state.filters.category;
      renderAll();
    });

    // Filters & Sort
    dom.filterCategory.addEventListener('change', (e) => {
      state.filters.category = e.target.value;
      renderAll();
    });
    dom.filterPriority.addEventListener('change', (e) => {
      state.filters.priority = e.target.value;
      renderTaskList();
    });
    dom.filterStatus.addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderTaskList();
    });
    dom.sortBy.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderTaskList();
    });
    dom.resetFiltersBtn.addEventListener('click', resetFilters);

    // Task list event delegation
    dom.taskListContainer.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'open-add') {
        openTaskModal();
        return;
      }
      if (action === 'reset-filters') {
        resetFilters();
        return;
      }

      const card = actionEl.closest('[data-task-id]');
      if (!card) return;
      const taskId = card.dataset.taskId;

      if (action === 'toggle-complete') {
        toggleTaskCompletion(taskId);
      } else if (action === 'edit-task') {
        const task = state.tasks.find((t) => t.id === taskId);
        if (task) openTaskModal(task);
      } else if (action === 'delete-task') {
        openConfirmDelete(taskId);
      }
    });

    // Add / Edit Modal
    dom.addTaskBtn.addEventListener('click', () => openTaskModal());
    dom.closeTaskModalBtn.addEventListener('click', closeTaskModal);
    dom.cancelTaskModalBtn.addEventListener('click', closeTaskModal);
    dom.taskModal.addEventListener('click', (e) => {
      if (e.target === dom.taskModal) closeTaskModal();
    });
    dom.taskForm.addEventListener('submit', handleTaskFormSubmit);
    dom.taskTitleInput.addEventListener('input', () => {
      if (dom.taskTitleInput.value.trim()) {
        dom.titleErrorMsg.classList.add('hidden');
        dom.taskTitleInput.classList.remove('is-invalid');
      }
    });

    // Confirm Delete Modal
    dom.closeConfirmModalBtn.addEventListener('click', closeConfirmDelete);
    dom.cancelDeleteBtn.addEventListener('click', closeConfirmDelete);
    dom.confirmDeleteBtn.addEventListener('click', executeDelete);
    dom.confirmModal.addEventListener('click', (e) => {
      if (e.target === dom.confirmModal) closeConfirmDelete();
    });

    // Settings
    dom.themeToggleBtn.addEventListener('click', toggleTheme);
    dom.exportJsonBtn.addEventListener('click', exportTasksJSON);
    dom.importJsonBtn.addEventListener('click', () => dom.importJsonInput.click());
    dom.importJsonInput.addEventListener('change', handleImportJSON);
    dom.loadSamplesBtn.addEventListener('click', loadSampleTasks);
    dom.clearCompletedBtn.addEventListener('click', clearCompletedTasks);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.taskModal.classList.contains('hidden')) closeTaskModal();
        else if (!dom.confirmModal.classList.contains('hidden')) closeConfirmDelete();
        else if (!dom.notifPopover.classList.contains('hidden')) {
          dom.notifPopover.classList.add('hidden');
          dom.notificationBtn.setAttribute('aria-expanded', 'false');
        } else if (dom.sidebar.classList.contains('open')) {
          closeMobileSidebar();
        }
      }
    });
  }

  /* ─── INITIALIZATION ────────────────────────────────────────── */
  function init() {
    loadFromStorage();
    applyTheme();
    renderHeaderDate();
    bindEvents();
    renderAll();
  }

  init();
})();
