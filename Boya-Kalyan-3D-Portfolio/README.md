# Boya Kalyan â€” Luxury Editorial 3D Personal Portfolio

An internationally inspired, minimalist luxury **3D Personal Portfolio Experience** engineered with **Semantic HTML5**, **Modern Luxury CSS3 (Warm Ivory, Soft Silver & Champagne Gold)**, **Vanilla ES6+ JavaScript**, **Three.js (Lag-Free WebGL Ambient Wireframe Scenography)**, **GSAP 3 (ScrollTrigger)**, and the **Web Audio API**.

> **Internship:** OASIS INFOBYTE â€” Web Development and Designing  
> **Level:** 1 Â· **Task:** 2 â€” Personal Portfolio  
> **Developer:** **BOYA KALYAN**  
> **Specialization:** B.Tech Computer Science Engineering (AI & ML) Â· Sathyabama University (2025â€“2029)  
> **Email:** [boyakalyan09@gmail.com](mailto:boyakalyan09@gmail.com)  
> **GitHub:** [https://github.com/boyakalyan](https://github.com/boyakalyan)  
> **LinkedIn:** [https://www.linkedin.com/in/boya-kalyan-0222973b8](https://www.linkedin.com/in/boya-kalyan-0222973b8)

---

## âœ¨ Creative Direction: Minimalist Luxury Editorial (Light Theme)

This portfolio reflects the aesthetics of world-class design studios, combining editorial typography, generous breathing room, high-contrast black-on-white photography, and subtle 3D kinetic interaction:

- **Dominant Light Palette:**
  - **Pure White (`#FFFFFF`)** & **Soft Ivory (`#FAFAF8`)**: Crisp, immaculate editorial canvas.
  - **Warm White (`#FDFCF9`)** & **Light Grey (`#F3F4F6`)**: Subtle card backgrounds and elevated surfaces.
  - **Soft Silver (`#D9DDE3`)**: Minimalist borders, technical hairline dividers, and wireframe rings.
  - **Champagne Gold (`#C7A66A`)**: Muted, sophisticated luxury accent for badges, indicators, and kinetic highlights.
  - **Deep Charcoal / Black (`#1C1C1E`)**: High-contrast, razor-sharp typography and primary action pills.
- **Strict Single Dark Screen Rule:**
  - The **ONLY** dark screen in the entire application is the **Opening 4-Scene Cinematic Title Intro (`#cinematicIntro`)**.
  - Once the intro completes, it dissolves via an organic white light flare into the pure light-themed portfolio. No dark sections, black cards, or jarring dark patches exist anywhere on the main site.
- **Strict Photo Identity Preservation:**
  - **Original Profile Photograph (`assets/kalyan-profile.jpg`)**: Boya Kalyan wearing a crisp black shirt against an editorial studio background.
  - **100% Authentic Identity**: Zero synthetic face replacement, generative distortion, or artificial smoothing.
  - **Editorial Presentation**: The black-shirt portrait creates a striking, high-contrast focal point against the white and champagne gold background, enhanced by interactive 3D perspective mouse tilt and dynamic light sheen.

---

## ðŸŽ¬ 4-Scene Pure Black Cinematic Title Intro

When first arriving on the website, visitors experience a bespoke cinematic title introduction set against a pure black void before entering the light editorial space:

1. **Scene 1 â€” The Void Dot (`0.0s â€“ 0.8s`):**
   - Minimalist champagne gold dot pulses softly in the center of an absolute pure black screen (`#000000`).
2. **Scene 2 â€” Typography Arrival ("BOYA KALYAN") (`0.9s â€“ 2.8s`):**
   - Each letter of `BOYA KALYAN` arrives with staggered 3D perspective, transitioning from a soft 12px blur to crystal-clear sharp focus.
   - Elegant metadata reveals underneath: *B.TECH CSE (AI & ML) Â· SATHYABAMA UNIVERSITY*.
3. **Scene 3 â€” Organic White Flare Transition (`2.8s â€“ 3.6s`):**
   - A soft circular white light flare expands organically from the center, smoothly dissolving the black void into pure light.
4. **Scene 4 â€” Coordinated Portfolio Reveal (`3.6s â€“ 4.2s`):**
   - The white header slides down, hero typography cascades into position, and the black-shirt portrait stage glides into place with smooth 3D presence.

### Intro Controls & UX Considerations
- **Skip Intro:** Visitors can click `SKIP INTRO` at any millisecond to immediately bypass the animation.
- **Session Memory:** Stored in `sessionStorage('bk_portfolio_intro_seen')` so internal navigations and page reloads are instantaneous without re-triggering the full intro.
- **Replay Intro:** A dedicated `REPLAY INTRO` button in the global navigation bar allows visitors and evaluators to trigger the complete cinematic title sequence at any time.

---

## âš¡ Performance Engineering & Zero-Lag Architecture

A common flaw in 3D web portfolios is running continuous CPU loops with thousands of particles calculated per frame using JavaScript math functions, causing severe thread-blocking and frame drops. 

This project solves performance from first principles:

| Metric | Target | Implementation |
|---|---|---|
| **Frame Rate** | **60 â€“ 120 FPS** | Capped Device Pixel Ratio (`Math.min(dpr, 1.5)`), lightweight WebGL wireframe geometry, zero CPU particle loops. |
| **GPU Efficiency** | **Battery Saver Mode** | Window Visibility API pauses `requestAnimationFrame` automatically when the tab is hidden or backgrounded. |
| **Asset Overhead** | **Zero External Audio Files** | Web Audio API synthesizes luxury chimes mathematically (zero HTTP 404s, zero bandwidth cost). |
| **Accessibility** | **WCAG 2.1 AA** | High contrast ratios (deep charcoal `#1C1C1E` on white `#FFFFFF`), `skip-link`, native `<dialog>` modal with focus management, and `prefers-reduced-motion` compliance. |

---

## ðŸ—‚ï¸ Project Directory & Architecture

```
Boya-Kalyan-3D-Portfolio/
â”œâ”€â”€ index.html              # Semantic HTML5 luxury editorial structure (Sora & Space Grotesk)
â”œâ”€â”€ style.css               # Light luxury design system, typography, 3D card tilt & responsive layout
â”œâ”€â”€ script.js              # 4-scene intro, Three.js ambient scenography, tilt, filters & modal controller
â”œâ”€â”€ README.md               # Comprehensive documentation and setup instructions
â”œâ”€â”€ assets/
â”‚   â””â”€â”€ kalyan-profile.jpg   # Boya Kalyan's original authentic photograph (black shirt)
â””â”€â”€ screenshots/          # Portfolio showcase previews
```

---

## ðŸ’» Key Sections & Features

### 1. Hero Section & 3D Interactive Portrait
- Massive luxury editorial headline: **BOYA KALYAN**.
- **Kinetic Role Rotator:** Types smoothly through *AI/ML Enthusiast*, *AI Engineer*, *Web Developer*, and *Software Engineer*.
- **3D Portrait Stage:** Boya Kalyan's original black-shirt photo surrounded by champagne gold and silver hairline frames, reacting to cursor movement with realistic 3D perspective tilt and dynamic light sheen.

### 2. About & Academic Roadmap
- Academic dossier: B.Tech Computer Science and Engineering (AI & ML) at **Sathyabama University** (2025â€“2029, Pursuing).
- Core philosophy: Practical artificial intelligence, high-performance web systems, and human-centric UI design.
- Multi-year engineering milestone timeline:
  - **Year 1 (2025):** Core Programming, Algorithms, Advanced Mathematics, Web Foundations.
  - **Year 2 (2026):** Full-Stack Web Development, Data Structures, Applied ML, SIST Hub.
  - **Year 3 (2027):** Deep Learning, NLP, Distributed Systems, CampusGPT AI Ecosystem.
  - **Year 4 (2028â€“2029):** Production AI Engineering, High-Scale Systems, Industry Placement.

### 3. Interactive 3D Skills Matrix
- Category filtering: **All Stack**, **AI & ML**, **Core Languages**, **Web & Frontend**, **Cloud & Data**.
- Filtered skills: Python, Java, C++, HTML5, CSS3, JavaScript (ES6+), React.js, Tailwind CSS, Node.js, Express, MongoDB, MySQL, Git, GitHub, Machine Learning, Scikit-learn, Neural Networks, Predictive Modeling.
- Clean 3D card tilt and luxury badge indicators.

### 4. Featured Projects
1. **SIST Hub â€” Unified Academic Portal:**
   - Tailored specifically for Sathyabama Institute of Science and Technology students.
   - Centralizes schedules, syllabus references, announcements, and study material.
   - Includes full architecture modal and repository links.
2. **CampusGPT â€” Flagship AI Student Ecosystem (All 6 Modules):**
   - **Module 01: AI Chatbot** â€” 24/7 intelligent academic and campus assistant.
   - **Module 02: Resume Analyzer** â€” ATS match scoring and keyword optimization.
   - **Module 03: Mock Interview** â€” Technical coding and HR behavioral simulation with feedback.
   - **Module 04: Placement Prediction** â€” ML supervised readiness classifier based on academic telemetry.
   - **Module 05: Job Recommendation** â€” Vector-based skill-to-job matching engine.
   - **Module 06: Student Dashboard** â€” Unified visual progress and performance telemetry.

### 5. Professional Certifications
- **Python for Data Science & AI**
- **Artificial Intelligence Fundamentals**
- **Data Analysis with Microsoft Excel**

### 6. Interactive Inspection Modal (`<dialog id="detailModal">`)
- Native, keyboard-accessible inspection modal providing deep-dive architecture specs, bullet points, tags, and direct repository links for every project, module, and certification.

### 7. Connect & Contact
- **1-Click Email Copy:** Copies `boyakalyan09@gmail.com` to the clipboard with visual tooltip feedback.
- **Direct Mailto Dispatch:** Validated form with real-time field checking, launching pre-filled email client.
- **Social Channels:** Direct verified links to Boya Kalyan's GitHub and LinkedIn.

---

## ðŸš€ How to Run the Project Locally

### Option A: VS Code Live Server (Recommended)
1. Open Visual Studio Code.
2. Click **File â†’ Open Folder...** and select:
   ```
   c:\Users\abhieee\OneDrive\Desktop\intenship\Boya-Kalyan-3D-Portfolio
   ```
3. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
4. Right-click `index.html` and select **Open with Live Server**.
5. The browser will open automatically at `http://127.0.0.1:5500`.

### Option B: Python HTTP Server (Built-in)
Open PowerShell or Terminal in the project root:
```powershell
cd "c:\Users\abhieee\OneDrive\Desktop\intenship\Boya-Kalyan-3D-Portfolio"
python -m http.server 8000
```
Open `http://localhost:8000` in Google Chrome, Microsoft Edge, or Firefox.

### Option C: Direct File Opening
Double-click `index.html` in Windows File Explorer. All dependencies (Three.js and GSAP) load via secure HTTPS CDNs.

---

## âœ… OASIS INFOBYTE Submission Checklist

- [x] Level 1 Task 2: Personal Portfolio Website
- [x] Authentic Personal Identity: **BOYA KALYAN**
- [x] Institution: **Sathyabama University** (B.Tech CSE - AI & ML, 2025â€“2029)
- [x] Authentic Original Profile Photo: Preserved with 100% facial integrity (`assets/kalyan-profile.jpg`)
- [x] Theme: Minimalist Luxury Editorial Light Theme (Pure White, Soft Ivory, Champagne Gold, Charcoal)
- [x] Title Intro: 4-Scene Pure Black Title Experience fading into pure light
- [x] Performance: High-performance Three.js WebGL (no CPU lag, 60â€“120 FPS)
- [x] Responsive: 100% responsive across mobile, tablet, laptop, and ultra-wide desktop
- [x] Accessible: Semantic HTML5, ARIA labels, focus states, and native dialog modal
- [x] Verified Code: Zero console errors, valid JavaScript (`node --check` passed)
