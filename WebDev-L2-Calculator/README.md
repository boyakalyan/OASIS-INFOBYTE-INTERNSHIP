# Calculator

A refined, high-precision desktop-style calculator built with semantic HTML5, CSS3, and Vanilla ES6+ JavaScript. Designed around a matte graphite, warm black, and champagne-gold aesthetic with zero external dependencies and instantaneous synchronous calculation.

## Features

- **Standard & Scientific Modes:** Clean 4×5 standard layout with an expandable scientific panel (`sin`, `cos`, `tan`, `log`, `ln`, `√`, `x²`, `xʸ`, `1/x`, `π`, `e`, `Ans`, `(`, `)`, and `DEG`/`RAD` switching).
- **Custom Recursive-Descent Parser:** Evaluates expressions synchronously with exact mathematical operator precedence, implicit multiplication, parentheses, negative numbers, percentages, and zero `eval()`.
- **Floating-Point Error Prevention:** Eliminates IEEE-754 artifacts (e.g., `0.1 + 0.2 = 0.3`) and handles division by zero or invalid domain inputs gracefully.
- **Full Keyboard Support:** Supports numeric keys `0–9`, `.`, `+`, `-`, `*`, `/`, `%`, `^`, `(`, `)`, `Enter`/`=`, `Backspace`, and `Escape` without blocking standard browser shortcuts.
- **Calculation History:** Persists the latest 10 calculations in `localStorage` with one-click result reuse and instant clearing.
- **Installable PWA & Offline Support:** Includes a web app manifest, custom desktop/mobile icons, and a Service Worker (`sw.js`) so the calculator installs as a standalone app and works completely offline after the first visit.
- **Performance First:** Zero third-party frameworks, zero continuous animation loops, zero `backdrop-filter` blur overhead, event-delegated handlers, and minimal DOM writes.
- **Responsive Design:** Adapts cleanly across desktop, laptop, tablet, and mobile viewports.

## Project Structure

```
WebDev-L2-Calculator/
├── index.html          # Application structure, PWA metadata, and calculator controls
├── style.css           # Matte graphite and champagne-gold design system
├── script.js           # Custom parser, state manager, history, keyboard & PWA install hooks
├── manifest.json       # Web App Manifest (standalone display, theme, icons)
├── sw.js               # Service Worker for offline-first caching
├── icons/              # Vector and PNG app icons (180, 192, 512, maskable)
├── README.md           # Project overview and usage guide
└── screenshots/        # Desktop and mobile preview captures
```

## Technologies Used

- **HTML5** — Semantic structure and accessible ARIA attributes
- **CSS3** — CSS Grid, Flexbox, custom properties, and responsive media queries
- **JavaScript (ES6+)** — Tokenizer, recursive-descent expression parser, event delegation, and `localStorage`

## How to Run

Open `index.html` directly in any modern browser, or start a lightweight local HTTP server:

```bash
cd WebDev-L2-Calculator
python -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

## Installing as a Desktop App (Windows PWA)

1. Serve the project over `http://localhost:8000` (or deploy to HTTPS — Service Workers require `localhost` or HTTPS).
2. Open the app in **Google Chrome** or **Microsoft Edge**.
3. Click the **Install** button in the calculator top bar, or click the **Install Calculator** icon in the browser's address bar.
4. Once installed, **Calculator** launches in its own standalone window without browser navigation bars and continues to work offline.
