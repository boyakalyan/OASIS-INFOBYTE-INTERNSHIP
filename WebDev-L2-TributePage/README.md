# Dr. A.P.J. Abdul Kalam — Premium Cinematic Tribute Website

> *"Dream, dream, dream. Dreams transform into thoughts and thoughts result in action."*
> — Dr. A.P.J. Abdul Kalam

---

## Overview

A premium, editorially art-directed tribute website dedicated to **Dr. Avul Pakir Jainulabdeen Abdul Kalam** — India's Missile Man, 11th President, scientist, educator and eternal dreamer.

This project is built as **OASIS INFOBYTE Level 2, Task 2** — a Tribute Page.

Design concept: **"The Man Who Dreamed Beyond the Sky"**

---

## Features

- **Cinematic intro overlay** — auto-dismisses after 3.5 s, with a skip button
- **Fixed navigation** with active-section highlighting, scroll-blur effect, and mobile slide-in menu
- **Scroll progress bar** — gold bar at viewport top tracks reading progress
- **Hero section** — editorial split layout (text + official portrait from Wikimedia Commons)
- **About section** — asymmetric storytelling grid
- **Timeline** — 8 milestones from 1931 to 2015, animated on scroll
- **Contributions** — 4 editorial panels (Space, Defence, Education, Technology)
- **Honours** — typographic award display (Padma Bhushan, Padma Vibhushan, Bharat Ratna)
- **Quote carousel** — 5 verified, accurately attributed quotes with auto-advance and keyboard support
- **Legacy section** — cinematic closing with editorial quote block
- **Scroll-reveal animations** — powered by `IntersectionObserver`
- **Hero parallax** — subtle vertical drift on scroll
- **Fully responsive** — desktop, tablet, and mobile layouts
- **Accessibility** — semantic HTML5, ARIA labels, keyboard navigation, focus management
- **`prefers-reduced-motion`** — all animations disabled for users who prefer it
- **Zero external JavaScript libraries** — vanilla JS only

---

## Design System

| Token | Value |
|-------|-------|
| Deep Midnight Navy | `#101B2B` |
| Warm Ivory | `#F7F4ED` |
| Muted Champagne Gold | `#C5A46D` |
| Charcoal | `#252525` |
| Soft Grey | `#8B8B8B` |

**Fonts:**
- **Playfair Display** — editorial headlines, quotes
- **Manrope** — body text, labels, UI elements

---

## Historical Accuracy

All biographical facts presented are sourced from verified historical records:

- **Wings of Fire: An Autobiography** — A.P.J. Abdul Kalam with Arun Tiwari (1999)
- Ministry of External Affairs, Government of India — official biographical records
- ISRO historical archives (SLV-3 / Rohini satellite, 1980)
- DRDO — IGMDP programme records

**Quotes** used are verified from published speeches and writings only. No invented statistics or paraphrased attributions are present.

---

## Image Credits

| Image | Source | Licence |
|-------|--------|---------|
| Presidential Portrait | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A._P._J._Abdul_Kalam.jpg) — Government of India | Public Domain |

The portrait is an official Government of India photograph released into the public domain. No AI-generated or unverified portraits are used.

---

## Project Structure

```
WebDev-L2-TributePage/
├── index.html          — Semantic HTML5 markup (all sections)
├── style.css           — CSS3 design system, layout, animations
├── script.js           — Vanilla JS: carousel, reveal, nav, parallax
├── assets/
│   └── kalam-portrait.jpg — Public-domain official portrait (Wikimedia Commons)
├── screenshots/        — Desktop and mobile previews
│   ├── desktop-preview.png
│   └── mobile-preview.png
└── README.md           — This file
```

---

## How to Run

**Option A — Open directly:**
```
Double-click index.html to open in any modern browser.
```

**Option B — Local dev server (recommended for best experience):**
```bash
# Using Node.js
npx serve .

# Using Python
python -m http.server 8080
```
Then navigate to `http://localhost:8080`.

> The font loading uses a non-blocking `media="print" onload="this.media='all'"` pattern —
> fonts load progressively. For the full visual experience, use a live server so Google Fonts
> can load from the CDN.

---

## Browser Support

| Browser | Support |
|---------|---------|
| Chrome 90+ | ✅ Full |
| Edge 90+ | ✅ Full |
| Firefox 88+ | ✅ Full |
| Safari 14+ | ✅ Full |
| Mobile Chrome / Safari | ✅ Full |

---

## Accessibility

- Semantic HTML5 landmarks (`<header>`, `<main>`, `<footer>`, `<section>`, `<article>`)
- All interactive elements keyboard-accessible
- ARIA labels on nav, carousel, and progress bar
- Skip-intro button focusable and operable by keyboard
- `Escape` key closes mobile menu
- `prefers-reduced-motion: reduce` disables all animations and transitions
- Colour contrast meets WCAG 2.1 AA standards (ivory on navy, gold on navy)

---

## Tech Stack

- **HTML5** — semantic, accessible markup
- **CSS3** — custom properties, Grid, Flexbox, `IntersectionObserver`-driven animations
- **Vanilla JavaScript (ES6+)** — IIFE module pattern, zero dependencies
- **Google Fonts** — Playfair Display + Manrope (non-blocking load)
- **Wikimedia Commons** — public-domain imagery

---

*Built with care as a respectful tribute — OASIS INFOBYTE Level 2, Task 2*
