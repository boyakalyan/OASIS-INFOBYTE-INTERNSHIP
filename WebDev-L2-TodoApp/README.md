# TASKFLOW — Personal Productivity & To-Do Web Application

**OASIS INFOBYTE Internship — Level 2, Task 3**

A complete, interactive To-Do and personal productivity web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript**, featuring LocalStorage persistence, local-timezone due-date handling, priority & category management, real-time search/filtering/sorting, and responsive desktop and mobile layouts.

---

## Features

- **Dashboard Overview**: Live summary cards for **Total Tasks**, **Completed**, **Pending**, and **Overdue**, paired with a dynamic completion progress bar and an **Upcoming Schedule** preview.
- **Full Task CRUD**:
  - **Add Task**: Title (required with validation), description, due date, priority (`HIGH`, `MEDIUM`, `LOW`), category (`Personal`, `Study`, `Work`, `Projects`, `Other`), and optional reminder time. Duplicate-submission protection prevents accidental double saves.
  - **Edit Task**: Modify any task field, including priority and category, with immediate persistence.
  - **Delete Task**: Custom confirmation modal before permanent deletion.
  - **Complete & Restore**: Toggle tasks between completed and pending states with instant dashboard recalculation.
- **Navigation Views**:
  - `Dashboard`, `My Tasks`, `Today`, `Upcoming`, `Completed`, `Important`, `Categories`, and `Settings`.
- **Search, Filter & Sort**:
  - Real-time search by task title/description.
  - Filter by category, priority, and status (`Pending`, `Completed`, `Due Today`, `Upcoming`, `Overdue`).
  - Sort by **Newest First**, **Due Date**, or **Priority**.
- **Local-Timezone Calendar Logic**:
  - Accurately classifies overdue, due today, and upcoming tasks in the user's local timezone.
  - Notification popover highlights overdue tasks, tasks due today, and tasks with reminders.
- **LocalStorage Persistence**:
  - Automatically saves tasks and theme preferences under `taskflow_tasks_v1` and `taskflow_prefs_v1` with safe JSON parsing and validation.
- **Optional Utilities (in Settings)**:
  - Dark / Light theme toggle.
  - Export tasks as JSON backup & import previously exported JSON.
  - Load sample tasks or clear completed tasks.
- **Responsive & Accessible**:
  - Collapsible off-canvas sidebar on mobile/tablet, keyboard `Escape` support, ARIA attributes, and `prefers-reduced-motion` support.

---

## Project Structure

```text
WebDev-L2-TodoApp/
├── index.html          # Semantic HTML5 application shell & modals
├── style.css           # Design tokens, dark/light themes, responsive layout
├── script.js           # Modular Vanilla JS state, LocalStorage, & DOM logic
├── assets/             # Static assets directory
├── screenshots/        # Desktop & mobile verification screenshots
│   ├── desktop-preview.png
│   └── mobile-preview.png
└── README.md           # Project documentation
```

---

## How to Run

### Option 1: Open Directly
Open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local Development Server (Recommended)
```bash
# Using Python
python -m http.server 8080

# Or using Node.js
npx serve .
```
Then open `http://localhost:8080` in your browser.

---

## Tech Stack

- **HTML5** — Semantic landmarks, accessible forms & modals
- **CSS3** — CSS custom properties, Grid, Flexbox, responsive media queries
- **Vanilla JavaScript (ES6+)** — Zero external frameworks or libraries, event delegation, `localStorage`
- **Google Fonts** — `Manrope`, `Inter`, and `Space Grotesk` (non-blocking load)
