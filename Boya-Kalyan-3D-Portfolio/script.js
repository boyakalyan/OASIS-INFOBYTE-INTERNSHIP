/**
 * ==========================================================================
 * BOYA KALYAN â€” LUXURY EDITORIAL 3D PORTFOLIO ENGINE
 * Pure Light Editorial Aesthetic Â· Pure Black 4-Scene Title Intro
 * Three.js WebGL (Lag-Free Ambient Wireframe) Â· GSAP 3 & ScrollTrigger Â· ES6+
 * Developer: BOYA KALYAN | Sathyabama University (2025â€“2029)
 * OASIS INFOBYTE Internship: Level 1 Task 2
 * ==========================================================================
 */

(function () {
  'use strict';

  // Environment Capabilities
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ==========================================================================
     01. LUXURY MINIMALIST WEB AUDIO ENGINE (SYNTHESIZED WEB AUDIO API)
     Zero external MP3 dependencies â€” crystal-clear acoustic luxury chimes
     ========================================================================== */
  class LuxuryAudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.toggleBtn = document.getElementById('audioToggleBtn');
      this.label = this.toggleBtn ? this.toggleBtn.querySelector('.audio-label') : null;

      if (this.toggleBtn) {
        this.toggleBtn.addEventListener('click', () => this.toggle());
      }
    }

    initContext() {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggle() {
      this.initContext();
      this.enabled = !this.enabled;
      if (this.toggleBtn) {
        this.toggleBtn.setAttribute('aria-pressed', String(this.enabled));
        if (this.enabled) {
          this.toggleBtn.classList.add('is-active');
        } else {
          this.toggleBtn.classList.remove('is-active');
        }
      }
      if (this.label) {
        this.label.textContent = this.enabled ? 'FX: ON' : 'FX: OFF';
      }
      if (this.enabled) {
        this.playChime(660, 0.12, 'sine');
      }
    }

    playTone(frequency = 520, duration = 0.08, type = 'sine', gainVal = 0.04) {
      if (!this.enabled || !this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

        gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
      } catch (e) {
        // Audio policy or context error graceful fallback
      }
    }

    playClick() {
      this.playTone(880, 0.05, 'triangle', 0.03);
    }

    playHover() {
      this.playTone(440, 0.04, 'sine', 0.015);
    }

    playChime(freq = 587.33, dur = 0.35, type = 'sine') {
      this.playTone(freq, dur, type, 0.05);
    }

    playModalOpen() {
      if (!this.enabled || !this.ctx) return;
      this.playTone(523.25, 0.15, 'sine', 0.04);
      setTimeout(() => this.playTone(659.25, 0.25, 'sine', 0.03), 80);
    }
  }

  const luxuryAudio = new LuxuryAudioEngine();

  /* ==========================================================================
     02. PURE BLACK CINEMATIC TITLE INTRO (4-SCENE CHOREOGRAPHY)
     Strict Rule: Pure black opening experience, fading seamlessly into pure light
     ========================================================================== */
  class CinematicIntroController {
    constructor() {
      this.introEl = document.getElementById('cinematicIntro');
      this.skipBtn = document.getElementById('skipIntroBtn');
      this.replayBtn = document.getElementById('replayIntroBtn');
      this.scene1 = document.getElementById('introScene1');
      this.scene2 = document.getElementById('introScene2');
      this.scene3 = document.getElementById('introScene3');
      this.chars = document.querySelectorAll('.intro-char');
      this.label = document.querySelector('.intro-label');
      this.meta = document.querySelector('.intro-meta');
      this.timeline = null;
      this.isComplete = false;

      this.init();
    }

    init() {
      if (!this.introEl) return;

      if (this.skipBtn) {
        this.skipBtn.addEventListener('click', () => {
          luxuryAudio.playClick();
          this.skip();
        });
      }

      if (this.replayBtn) {
        this.replayBtn.addEventListener('click', () => {
          luxuryAudio.playClick();
          this.replay();
        });
      }

      // Check session storage for repeat visitors
      const hasSeenIntro = sessionStorage.getItem('bk_portfolio_intro_seen');
      if (hasSeenIntro === 'true') {
        // Fast-path bypass for instantaneous buttery repeat visits
        this.finishInstantly();
      } else {
        // First visit: play full cinematic title intro
        this.playIntro();
      }
    }

    playIntro() {
      this.isComplete = false;
      document.body.classList.add('is-loading');
      this.introEl.style.display = 'flex';
      this.introEl.style.opacity = '1';
      this.introEl.style.pointerEvents = 'auto';

      if (typeof gsap === 'undefined' || prefersReducedMotion) {
        // Fallback if GSAP is unavailable or reduced motion preferred
        setTimeout(() => this.finish(), 2200);
        return;
      }

      // Reset initial styles
      gsap.set(this.scene1, { opacity: 1 });
      gsap.set(this.scene2, { opacity: 0 });
      gsap.set(this.scene3, { opacity: 0 });
      gsap.set(this.chars, { opacity: 0, y: 35, filter: 'blur(12px)', scale: 0.92 });
      if (this.label) gsap.set(this.label, { opacity: 0, y: -15 });
      if (this.meta) gsap.set(this.meta, { opacity: 0, y: 15 });

      this.timeline = gsap.timeline({
        onComplete: () => this.finish()
      });

      // SCENE 1: Minimal void dot pulse on pure black background (0s - 0.8s)
      this.timeline
        .to('.scene-1-dot', {
          scale: 1.5,
          opacity: 0.9,
          duration: 0.8,
          ease: 'power2.inOut'
        })
        .to(this.scene1, {
          opacity: 0,
          duration: 0.4,
          ease: 'power2.out'
        });

      // SCENE 2: The name BOYA KALYAN arrives in sharp focus & perspective (0.9s - 2.8s)
      this.timeline
        .to(this.scene2, { opacity: 1, duration: 0.3 }, '-=0.2')
        .to(this.label, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.1')
        .to(this.chars, {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          scale: 1,
          duration: 0.9,
          stagger: 0.05,
          ease: 'power4.out'
        }, '-=0.3')
        .to(this.meta, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.4')
        .to({}, { duration: 0.8 }); // Hold scene 2 for impact

      // SCENE 3 & 4: White light flare expansion & smooth transition into the light portfolio (2.8s - 3.8s)
      this.timeline
        .to(this.scene3, { opacity: 1, duration: 0.3 })
        .to('.white-light-flare', {
          scale: 35,
          opacity: 1,
          duration: 0.9,
          ease: 'power3.inOut'
        }, '-=0.2')
        .to(this.introEl, {
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out'
        }, '-=0.2');
    }

    skip() {
      if (this.timeline) {
        this.timeline.kill();
      }
      this.finish();
    }

    finish() {
      if (this.isComplete) return;
      this.isComplete = true;
      sessionStorage.setItem('bk_portfolio_intro_seen', 'true');

      if (typeof gsap !== 'undefined') {
        gsap.to(this.introEl, {
          opacity: 0,
          duration: 0.5,
          ease: 'power2.out',
          onComplete: () => {
            this.introEl.style.display = 'none';
            document.body.classList.remove('is-loading');
            this.triggerHeroEntrance();
          }
        });
      } else {
        this.introEl.style.opacity = '0';
        setTimeout(() => {
          this.introEl.style.display = 'none';
          document.body.classList.remove('is-loading');
          this.triggerHeroEntrance();
        }, 300);
      }
    }

    finishInstantly() {
      this.isComplete = true;
      if (this.introEl) {
        this.introEl.style.display = 'none';
        this.introEl.style.opacity = '0';
      }
      document.body.classList.remove('is-loading');
      setTimeout(() => this.triggerHeroEntrance(), 100);
    }

    replay() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      sessionStorage.removeItem('bk_portfolio_intro_seen');
      setTimeout(() => this.playIntro(), 300);
    }

    triggerHeroEntrance() {
      if (typeof gsap === 'undefined' || prefersReducedMotion) return;

      const header = document.getElementById('siteHeader');
      const heroBadges = document.querySelectorAll('.hero-badge-pill, .hero-editorial-title, .hero-role-bar, .hero-bio, .hero-metrics-row, .hero-actions-row, .hero-quick-social');
      const portrait = document.getElementById('portraitStage');

      gsap.fromTo(header,
        { y: -30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }
      );

      gsap.fromTo(heroBadges,
        { y: 25, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: 'power3.out', delay: 0.1 }
      );

      if (portrait) {
        gsap.fromTo(portrait,
          { scale: 0.94, opacity: 0, y: 30 },
          { scale: 1, opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: 0.2 }
        );
      }
    }
  }

  /* ==========================================================================
     03. HIGH-PERFORMANCE LIGHT LUXURY THREE.JS SCENOGRAPHY
     Zero particle loop lag. Elegant champagne gold & soft silver floating
     wireframe geometry with capped DPR, paused on visibility change.
     ========================================================================== */
  class LuxuryThreeScene {
    constructor() {
      this.canvas = document.getElementById('webgl-canvas');
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.meshGroup = null;
      this.outerRing = null;
      this.innerTorus = null;
      this.dustPoints = null;
      this.rafId = null;
      this.mouseX = 0;
      this.mouseY = 0;
      this.targetX = 0;
      this.targetY = 0;
      this.isPaused = false;

      this.init();
    }

    init() {
      if (!this.canvas || typeof THREE === 'undefined') return;

      try {
        // Renderer with capped DPR for 120 FPS buttery smooth performance
        this.renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance'
        });
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.z = 18;

        // Group container
        this.meshGroup = new THREE.Group();
        this.scene.add(this.meshGroup);

        // Luxury Materials: Champagne Gold (#C7A66A) & Soft Silver (#D9DDE3)
        const goldWireMat = new THREE.MeshBasicMaterial({
          color: 0xC7A66A,
          wireframe: true,
          transparent: true,
          opacity: 0.32
        });

        const silverWireMat = new THREE.MeshBasicMaterial({
          color: 0x94A3B8,
          wireframe: true,
          transparent: true,
          opacity: 0.22
        });

        // Object 1: Outer delicate luxury torus knot
        const knotGeo = new THREE.TorusKnotGeometry(4.8, 1.1, 72, 14, 2, 3);
        this.innerTorus = new THREE.Mesh(knotGeo, goldWireMat);
        this.meshGroup.add(this.innerTorus);

        // Object 2: Surrounding fine orbital ring
        const ringGeo = new THREE.TorusGeometry(8.2, 0.08, 16, 80);
        this.outerRing = new THREE.Mesh(ringGeo, silverWireMat);
        this.outerRing.rotation.x = Math.PI / 3;
        this.meshGroup.add(this.outerRing);

        // Lightweight ambient star/particle dust (only 350 particles, zero per-frame CPU calc)
        const particleCount = 350;
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount * 3; i += 3) {
          positions[i] = (Math.random() - 0.5) * 45;
          positions[i + 1] = (Math.random() - 0.5) * 45;
          positions[i + 2] = (Math.random() - 0.5) * 35;
        }
        const particlesGeo = new THREE.BufferGeometry();
        particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const particlesMat = new THREE.PointsMaterial({
          color: 0xC7A66A,
          size: 0.09,
          transparent: true,
          opacity: 0.45
        });
        this.dustPoints = new THREE.Points(particlesGeo, particlesMat);
        this.meshGroup.add(this.dustPoints);

        // Position group softly to the right/background
        this.meshGroup.position.set(2, 0, -2);

        // Event listeners
        window.addEventListener('resize', () => this.onResize(), { passive: true });
        window.addEventListener('mousemove', (e) => this.onMouseMove(e), { passive: true });

        // Pause when tab is invisible to save battery and GPU
        document.addEventListener('visibilitychange', () => {
          this.isPaused = document.hidden;
          if (!this.isPaused) this.tick();
        });

        this.tick();
      } catch (err) {
        console.warn('WebGL init gracefully bypassed:', err);
      }
    }

    onMouseMove(e) {
      this.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    }

    onResize() {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    tick() {
      if (this.isPaused) return;

      // Smooth lerp on parallax
      this.targetX += (this.mouseX * 0.8 - this.targetX) * 0.04;
      this.targetY += (this.mouseY * 0.8 - this.targetY) * 0.04;

      if (this.meshGroup) {
        this.meshGroup.rotation.y += 0.0022;
        this.meshGroup.rotation.x += 0.0011;
        this.meshGroup.position.x = 2 + this.targetX;
        this.meshGroup.position.y = -this.targetY;
      }

      if (this.outerRing) {
        this.outerRing.rotation.z -= 0.0018;
      }

      if (this.dustPoints) {
        this.dustPoints.rotation.y -= 0.0005;
      }

      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  /* ==========================================================================
     04. INTERACTIVE 3D PORTRAIT STAGE (BOYA KALYAN ORIGINAL PHOTO)
     Smooth 3D perspective mouse tilt and champagne/silver dynamic light sheen
     ========================================================================== */
  class Portrait3DTilt {
    constructor() {
      this.stage = document.getElementById('portraitStage');
      this.card = document.getElementById('portraitCard');
      this.sheen = document.getElementById('portraitSheen');

      if (!this.stage || !this.card || !isFinePointer || prefersReducedMotion) return;

      this.stage.addEventListener('mousemove', (e) => this.onMove(e));
      this.stage.addEventListener('mouseleave', () => this.onLeave());
      this.stage.addEventListener('mouseenter', () => luxuryAudio.playHover());
    }

    onMove(e) {
      const rect = this.card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -9; // Max 9 deg tilt
      const rotateY = ((x - centerX) / centerX) * 9;

      this.card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1)`;

      if (this.sheen) {
        const pctX = ((x / rect.width) * 100).toFixed(1);
        const pctY = ((y / rect.height) * 100).toFixed(1);
        this.sheen.style.background = `radial-gradient(circle at ${pctX}% ${pctY}%, rgba(199, 166, 106, 0.22) 0%, rgba(255, 255, 255, 0.45) 30%, transparent 70%)`;
      }
    }

    onLeave() {
      this.card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      this.card.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';

      if (this.sheen) {
        this.sheen.style.background = 'radial-gradient(circle at 50% 50%, rgba(199, 166, 106, 0.08) 0%, transparent 60%)';
      }

      setTimeout(() => {
        this.card.style.transition = '';
      }, 600);
    }
  }

  /* ==========================================================================
     05. KINETIC ROLE TYPING ROTATOR
     Rotates through: AI/ML Enthusiast, AI Engineer, Web Developer, Software Engineer
     ========================================================================== */
  class KineticRoleRotator {
    constructor() {
      this.el = document.getElementById('kineticRole');
      this.roles = [
        'AI/ML Enthusiast',
        'AI Engineer',
        'Web Developer',
        'Software Engineer'
      ];
      this.roleIndex = 0;
      this.charIndex = 0;
      this.isDeleting = false;
      this.typingSpeed = 75;
      this.deletingSpeed = 38;
      this.holdDelay = 1800;

      if (!this.el) return;

      if (prefersReducedMotion) {
        this.el.textContent = 'AI & ML Engineer';
        return;
      }

      this.tick();
    }

    tick() {
      const currentRole = this.roles[this.roleIndex];

      if (this.isDeleting) {
        this.charIndex--;
        this.el.textContent = currentRole.substring(0, this.charIndex);
      } else {
        this.charIndex++;
        this.el.textContent = currentRole.substring(0, this.charIndex);
      }

      let delta = this.isDeleting ? this.deletingSpeed : this.typingSpeed;

      if (!this.isDeleting && this.charIndex === currentRole.length) {
        delta = this.holdDelay;
        this.isDeleting = true;
      } else if (this.isDeleting && this.charIndex === 0) {
        this.isDeleting = false;
        this.roleIndex = (this.roleIndex + 1) % this.roles.length;
        delta = 400;
      }

      setTimeout(() => this.tick(), delta);
    }
  }

  /* ==========================================================================
     06. CUSTOM EDITORIAL CURSOR
     Fluid mouse-following dot and luxury ring with interactive hover states
     ========================================================================== */
  class LuxuryEditorialCursor {
    constructor() {
      this.dot = document.getElementById('cursorDot');
      this.ring = document.getElementById('cursorRing');
      this.mouseX = -100;
      this.mouseY = -100;
      this.ringX = -100;
      this.ringY = -100;
      this.isHovering = false;

      if (!this.dot || !this.ring || !isFinePointer) return;

      window.addEventListener('mousemove', (e) => {
        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
        this.dot.style.transform = `translate3d(${this.mouseX}px, ${this.mouseY}px, 0)`;
      }, { passive: true });

      // Add hover state for interactive elements
      const interactives = document.querySelectorAll('a, button, input, textarea, .luxury-card, .skill-card, .module-card, .filter-pill, .cert-card');
      interactives.forEach((el) => {
        el.addEventListener('mouseenter', () => {
          this.ring.classList.add('is-hovered');
          luxuryAudio.playHover();
        });
        el.addEventListener('mouseleave', () => {
          this.ring.classList.remove('is-hovered');
        });
      });

      this.render();
    }

    render() {
      // Smooth lerp
      this.ringX += (this.mouseX - this.ringX) * 0.18;
      this.ringY += (this.mouseY - this.ringY) * 0.18;
      this.ring.style.transform = `translate3d(${this.ringX}px, ${this.ringY}px, 0)`;
      requestAnimationFrame(() => this.render());
    }
  }

  /* ==========================================================================
     07. STICKY HEADER & ACTIVE SECTION NAV SPY
     ========================================================================== */
  class NavigationController {
    constructor() {
      this.header = document.getElementById('siteHeader');
      this.navLinks = document.querySelectorAll('.nav-menu .nav-item');
      this.sections = document.querySelectorAll('section[id]');
      this.mobileBtn = document.getElementById('mobileMenuBtn');
      this.drawer = document.getElementById('mobileDrawer');
      this.drawerClose = document.getElementById('drawerCloseBtn');
      this.drawerLinks = document.querySelectorAll('.drawer-nav-item');

      this.init();
    }

    init() {
      window.addEventListener('scroll', () => this.onScroll(), { passive: true });

      if (this.mobileBtn && this.drawer) {
        this.mobileBtn.addEventListener('click', () => this.toggleDrawer(true));
      }
      if (this.drawerClose) {
        this.drawerClose.addEventListener('click', () => this.toggleDrawer(false));
      }
      this.drawerLinks.forEach((link) => {
        link.addEventListener('click', () => this.toggleDrawer(false));
      });

      // Smooth scroll click handler for internal links
      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
          const href = anchor.getAttribute('href');
          if (href === '#' || href === '#!') return;
          const target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            luxuryAudio.playClick();
            target.scrollIntoView({ behavior: 'smooth' });
          }
        });
      });
    }

    onScroll() {
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;

      // Header shadow/blur trigger
      if (this.header) {
        if (scrollY > 50) {
          this.header.classList.add('is-scrolled');
        } else {
          this.header.classList.remove('is-scrolled');
        }
      }

      // Section Nav Spy
      let currentSectionId = '';
      this.sections.forEach((sec) => {
        const top = sec.offsetTop - 140;
        const height = sec.offsetHeight;
        if (scrollY >= top && scrollY < top + height) {
          currentSectionId = sec.getAttribute('id');
        }
      });

      if (currentSectionId) {
        this.navLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${currentSectionId}`) {
            link.classList.add('is-active');
            link.setAttribute('aria-current', 'true');
          } else {
            link.classList.remove('is-active');
            link.removeAttribute('aria-current');
          }
        });
      }
    }

    toggleDrawer(open) {
      if (!this.drawer) return;
      luxuryAudio.playClick();
      if (open) {
        this.drawer.classList.add('is-open');
        this.drawer.setAttribute('aria-hidden', 'false');
        if (this.mobileBtn) this.mobileBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      } else {
        this.drawer.classList.remove('is-open');
        this.drawer.setAttribute('aria-hidden', 'true');
        if (this.mobileBtn) this.mobileBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    }
  }

  /* ==========================================================================
     08. SKILLS MATRIX INTERACTIVE FILTERING
     Filter across all, ai, languages, web, backend with smooth animation
     ========================================================================== */
  class SkillsMatrixFilter {
    constructor() {
      this.buttons = document.querySelectorAll('.skills-filter-row .filter-pill');
      this.cards = document.querySelectorAll('.skills-grid .skill-card');

      if (!this.buttons.length || !this.cards.length) return;

      this.buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const filter = btn.getAttribute('data-filter');
          luxuryAudio.playClick();
          this.applyFilter(filter, btn);
        });
      });
    }

    applyFilter(filter, activeBtn) {
      this.buttons.forEach((btn) => {
        const isActive = btn === activeBtn;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });

      this.cards.forEach((card) => {
        const categories = (card.getAttribute('data-category') || '').split(' ');
        const matches = filter === 'all' || categories.includes(filter);

        if (matches) {
          card.style.display = 'flex';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0) scale(1)';
          }, 20);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(15px) scale(0.96)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 250);
        }
      });
    }
  }

  /* ==========================================================================
     09. ACCESSIBLE INSPECTION MODAL (<dialog id="detailModal">)
     Rich structured dataset for SIST Hub, CampusGPT (all 6 modules) & Certs
     ========================================================================== */
  const MODAL_DATA = {
    'sist-hub': {
      kicker: 'PROJECT ARCHITECTURE // 01',
      heading: 'SIST Hub â€” Unified Academic Portal',
      desc: 'SIST Hub is a comprehensive web portal designed and engineered specifically for Sathyabama Institute of Science and Technology (SIST) students. It centralizes real-time academic timetables, course syllabi, faculty contacts, campus notices, and academic resource distribution in a clean, unified modern interface.',
      bullets: [
        'Centralized portal reducing multi-portal confusion for engineering students.',
        'High-performance client-side rendering with instant syllabus search and timetable visualization.',
        'Offline-first caching architecture ensuring continuous access during network drops.',
        'Secure administrative publishing pipeline for verified campus circulars and notes.'
      ],
      tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI', 'Academic Architecture', 'Sathyabama University'],
      notice: 'SIST Hub represents Boya Kalyan\'s foundational full-stack web development initiative for Sathyabama students, prioritizing clarity, accessibility, and frictionless academic productivity.',
      actionText: 'EXPLORE REPOSITORY / CODE',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'sist-hub-repo': {
      kicker: 'REPOSITORY ARCHITECTURE',
      heading: 'SIST Hub â€” Codebase & Branches',
      desc: 'The official source repository for SIST Hub, featuring semantic component structure, modular styling stylesheets, and client-side routing logic.',
      bullets: [
        'Clean folder layout separating UI templates, styling assets, and logic modules.',
        'Zero-dependency vanilla JavaScript foundation ensuring lightweight bundle and fast load.',
        'Strict semantic HTML5 markup conforming to WCAG 2.1 accessibility standards.'
      ],
      tags: ['Git Repository', 'Clean Code', 'Web Development', 'Open Source'],
      notice: 'This project is open for inspection on GitHub. You can view commit history, design choices, and modular stylesheet organization.',
      actionText: 'OPEN GITHUB REPOSITORY',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-chatbot': {
      kicker: 'CAMPUSGPT // MODULE 01',
      heading: 'AI Academic & Campus Chatbot',
      desc: 'An intelligent conversational agent built to answer campus questions, explain academic syllabus concepts, summarize lecture topics, and assist students with administrative inquiries 24/7.',
      bullets: [
        'Context-aware conversational intelligence tailored to university curriculum.',
        'Instant multi-turn question answering for computer science and engineering coursework.',
        'Natural language understanding with graceful fallback and structured responses.'
      ],
      tags: ['Python', 'NLP', 'LLM Prompt Engineering', 'Conversational AI', 'REST API'],
      notice: 'Module 01 is part of the integrated CampusGPT AI academic ecosystem engineered by Boya Kalyan.',
      actionText: 'VIEW PROJECT SOURCE',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-resume': {
      kicker: 'CAMPUSGPT // MODULE 02',
      heading: 'ATS Resume Analyzer & Keyword Scorer',
      desc: 'Automated resume evaluation engine that parses student CVs against specific job descriptions, computes Applicant Tracking System (ATS) match percentages, and highlights missing keywords.',
      bullets: [
        'PDF and DOCX text extraction pipeline with lexical normalization.',
        'Cosine similarity and TF-IDF scoring against target job descriptions.',
        'Actionable improvement recommendations highlighting formatting red flags and missing technical skills.'
      ],
      tags: ['Python', 'Text Mining', 'TF-IDF', 'Cosine Similarity', 'NLP', 'Career Tech'],
      notice: 'Helps students align their resumes with tier-1 software engineering and AI internship specifications.',
      actionText: 'VIEW GITHUB REPOSITORY',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-interview': {
      kicker: 'CAMPUSGPT // MODULE 03',
      heading: 'AI Mock Interview Simulator',
      desc: 'Interactive role-based interview system simulating real-world technical coding rounds and HR behavioral assessments with immediate dynamic evaluation.',
      bullets: [
        'Dynamic question generation mapped to candidate role (AI, Web, Data Structures).',
        'Real-time feedback on answer depth, clarity, and keyword precision.',
        'Confidence and readiness scoring matrix to prepare students for campus placements.'
      ],
      tags: ['Python', 'LLM Agent', 'Behavioral Rubric', 'Interactive Simulation'],
      notice: 'Designed to simulate technical screening interviews conducted by top tech recruiters.',
      actionText: 'VIEW CODE ON GITHUB',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-placement': {
      kicker: 'CAMPUSGPT // MODULE 04',
      heading: 'ML Placement Probability Classifier',
      desc: 'Supervised machine learning model trained on historical engineering placement benchmarks to evaluate student readiness based on academic CGPA, solved DSA problems, certifications, and project complexity.',
      bullets: [
        'Supervised classification pipeline utilizing Scikit-learn algorithms.',
        'Multi-factor feature engineering: CGPA, core skills, project count, and problem-solving metrics.',
        'Generates personalized readiness scores and identifies academic focus areas for placement clearance.'
      ],
      tags: ['Scikit-learn', 'Supervised Learning', 'Feature Engineering', 'Data Science', 'Python'],
      notice: 'Demonstrates practical application of predictive statistical modeling to student career advancement.',
      actionText: 'INSPECT ML PIPELINE',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-job': {
      kicker: 'CAMPUSGPT // MODULE 05',
      heading: 'Intelligent Job & Internship Matcher',
      desc: 'Semantic recommendation engine that maps student skill profiles, coursework, and personal interests to active entry-level engineering and internship opportunities.',
      bullets: [
        'Vector-based skill match algorithms mapping candidate strengths to company criteria.',
        'Personalized match percentages and direct application pathway links.',
        'Filters for remote, on-site, software development, and machine learning tracks.'
      ],
      tags: ['Recommendation Systems', 'Similarity Metrics', 'Python', 'Career Analytics'],
      notice: 'Bridges academic readiness with current industry software engineering job requisitions.',
      actionText: 'VIEW SOURCE CODE',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'mod-dashboard': {
      kicker: 'CAMPUSGPT // MODULE 06',
      heading: 'Student Analytical Performance Dashboard',
      desc: 'A unified interactive reporting interface that aggregates interview scores, ATS metrics, placement probability, and recommended learning pathways into actionable visual charts.',
      bullets: [
        'Comprehensive progress tracking with visual telemetry and performance breakdowns.',
        'Clean modern data visualization adhering to minimalist editorial design principles.',
        'Exportable career readiness dossiers suitable for academic mentors and placement officers.'
      ],
      tags: ['Data Visualization', 'UI/UX Design', 'JavaScript', 'Student Analytics'],
      notice: 'The central command interface unifying all 6 functional AI modules inside CampusGPT.',
      actionText: 'EXPLORE DASHBOARD CODE',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'campusgpt-full': {
      kicker: 'FLAGSHIP AI PROJECT // 02',
      heading: 'CampusGPT â€” Full End-to-End AI Ecosystem',
      desc: 'CampusGPT is an end-to-end intelligent student ecosystem engineered by Boya Kalyan. It combines Natural Language Processing, predictive Machine Learning classification, resume parsing, and mock interview simulation into a unified, high-performance platform for Sathyabama engineering students.',
      bullets: [
        'Integrated multi-module AI architecture spanning NLP, classification, and analytics.',
        'Designed specifically for B.Tech CSE students preparing for industry hiring cycles.',
        'Built with scalable Python microservices and modern responsive frontend.',
        'Combines conversational AI, data analytics, and career tech into one cohesive ecosystem.'
      ],
      tags: ['Python', 'Machine Learning', 'Natural Language Processing', 'Scikit-learn', 'Full-Stack AI'],
      notice: 'CampusGPT stands as Boya Kalyan\'s signature engineering project combining Artificial Intelligence, Machine Learning, and practical campus utility.',
      actionText: 'VIEW COMPLETE REPOSITORY',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'campusgpt-repo': {
      kicker: 'CODEBASE & ARCHITECTURE',
      heading: 'CampusGPT â€” GitHub Repository',
      desc: 'Explore the complete source code, ML model notebooks, data preprocessing pipelines, and user interface modules for CampusGPT.',
      bullets: [
        'Structured modular repository with dedicated directories for all 6 modules.',
        'Detailed documentation, setup requirements, and architecture breakdown.',
        'Continuous integration and test scripts validating API endpoints.'
      ],
      tags: ['GitHub', 'Open Source', 'Machine Learning Code', 'Clean Architecture'],
      notice: 'Access the complete source code and commit records on Boya Kalyan\'s official GitHub.',
      actionText: 'OPEN REPOSITORY ON GITHUB',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'cert-python': {
      kicker: 'PROFESSIONAL CREDENTIAL // 01',
      heading: 'Python for Data Science & AI',
      desc: 'Professional credential validating core competencies in Python programming, algorithmic data structures, data analysis with Pandas and NumPy, and machine learning foundations.',
      bullets: [
        'Object-oriented programming, modular scripting, and error handling.',
        'Data cleaning, transformation, and numerical manipulation with Pandas & NumPy.',
        'Exploratory data analysis and basic predictive modeling techniques.'
      ],
      tags: ['Python', 'Data Science', 'Pandas', 'NumPy', 'Credential'],
      notice: 'Official credential earned by Boya Kalyan demonstrating foundational programming and data analytics rigor.',
      actionText: 'VIEW GITHUB PROFILE / CERTS',
      actionUrl: 'https://github.com/boyakalyan'
    },
    'cert-ai': {
      kicker: 'PROFESSIONAL CREDENTIAL // 02',
      heading: 'Artificial Intelligence Fundamentals',
      desc: 'Comprehensive certification covering the foundational principles of artificial intelligence, search algorithms, neural network basics, NLP fundamentals, and computer vision architectures.',
      bullets: [
        'Supervised, unsupervised, and reinforcement learning paradigms.',
        'Ethical AI deployment, model evaluation metrics, and bias reduction.',
        'Core architectures behind modern deep learning and natural language systems.'
      ],
      tags: ['Artificial Intelligence', 'Machine Learning', 'Neural Networks', 'Credential'],
      notice: 'Aligned with Boya Kalyan\'s ongoing B.Tech CSE (AI & ML) specialization at Sathyabama University.',
      actionText: 'VIEW LINKEDIN PROFILE / CERTS',
      actionUrl: 'https://www.linkedin.com/in/boya-kalyan-0222973b8'
    },
    'cert-excel': {
      kicker: 'PROFESSIONAL CREDENTIAL // 03',
      heading: 'Data Analysis with Microsoft Excel',
      desc: 'Practical credential focused on business intelligence, advanced spreadsheet formulas, pivot tables, statistical summaries, and exploratory business data visualization.',
      bullets: [
        'Advanced functions (XLOOKUP, INDEX/MATCH, dynamic arrays).',
        'Pivot tables, data cleansing pipelines, and interactive summary slicers.',
        'Visual presentation of analytical insights and trend analysis.'
      ],
      tags: ['Excel', 'Data Analysis', 'Pivot Tables', 'Business Intelligence'],
      notice: 'Complements core machine learning workflows with robust exploratory spreadsheet analytics.',
      actionText: 'VIEW LINKEDIN CREDENTIALS',
      actionUrl: 'https://www.linkedin.com/in/boya-kalyan-0222973b8'
    }
  };

  class DetailModalController {
    constructor() {
      this.modal = document.getElementById('detailModal');
      this.kicker = document.getElementById('modalKicker');
      this.heading = document.getElementById('modalHeading');
      this.desc = document.getElementById('modalDesc');
      this.bullets = document.getElementById('modalBullets');
      this.tags = document.getElementById('modalTags');
      this.noticeText = document.getElementById('modalNoticeText');
      this.actionBtn = document.getElementById('modalExternalAction');
      this.closeBtn = document.getElementById('modalCloseBtn');

      this.init();
    }

    init() {
      if (!this.modal) return;

      // Attach click listeners to all modal trigger buttons
      document.querySelectorAll('.open-modal-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const modalKey = btn.getAttribute('data-modal');
          this.open(modalKey);
        });
      });

      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', () => this.close());
      }

      // Close on backdrop click
      this.modal.addEventListener('click', (e) => {
        const rect = this.modal.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          this.close();
        }
      });

      // Escape key handler
      this.modal.addEventListener('cancel', () => {
        luxuryAudio.playClick();
      });
    }

    open(key) {
      const data = MODAL_DATA[key];
      if (!data) return;

      luxuryAudio.playModalOpen();

      if (this.kicker) this.kicker.textContent = data.kicker;
      if (this.heading) this.heading.textContent = data.heading;
      if (this.desc) this.desc.textContent = data.desc;

      if (this.bullets) {
        this.bullets.innerHTML = '';
        data.bullets.forEach((b) => {
          const li = document.createElement('li');
          li.textContent = b;
          this.bullets.appendChild(li);
        });
      }

      if (this.tags) {
        this.tags.innerHTML = '';
        data.tags.forEach((t) => {
          const span = document.createElement('span');
          span.className = 'modal-tag';
          span.textContent = t;
          this.tags.appendChild(span);
        });
      }

      if (this.noticeText) this.noticeText.textContent = data.notice;

      if (this.actionBtn) {
        this.actionBtn.href = data.actionUrl;
        const span = this.actionBtn.querySelector('span');
        if (span) span.textContent = data.actionText;
      }

      if (typeof this.modal.showModal === 'function') {
        this.modal.showModal();
      } else {
        this.modal.setAttribute('open', '');
      }
      document.body.style.overflow = 'hidden';
    }

    close() {
      luxuryAudio.playClick();
      if (typeof this.modal.close === 'function') {
        this.modal.close();
      } else {
        this.modal.removeAttribute('open');
      }
      document.body.style.overflow = '';
    }
  }

  /* ==========================================================================
     10. 1-CLICK EMAIL CLIPBOARD COPY
     Copies boyakalyan09@gmail.com with visual confirmation tooltip
     ========================================================================== */
  class EmailCopyController {
    constructor() {
      this.btn = document.getElementById('copyEmailBtn');
      this.alert = document.getElementById('copyAlert');
      this.email = 'boyakalyan09@gmail.com';

      if (!this.btn) return;

      this.btn.addEventListener('click', () => this.copy());
    }

    copy() {
      luxuryAudio.playChime(784, 0.15, 'sine');

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(this.email)
          .then(() => this.showSuccess())
          .catch(() => this.fallback());
      } else {
        this.fallback();
      }
    }

    showSuccess() {
      if (this.alert) {
        this.alert.classList.add('is-visible');
        setTimeout(() => {
          this.alert.classList.remove('is-visible');
        }, 2400);
      }
    }

    fallback() {
      const input = document.createElement('input');
      input.value = this.email;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        this.showSuccess();
      } catch (err) {
        window.location.href = `mailto:${this.email}`;
      }
      document.body.removeChild(input);
    }
  }

  /* ==========================================================================
     11. CONTACT FORM VALIDATION & DIRECT MAILTO DISPATCH
     ========================================================================== */
  class ContactFormController {
    constructor() {
      this.form = document.getElementById('contactForm');
      this.nameInput = document.getElementById('contactName');
      this.emailInput = document.getElementById('contactEmail');
      this.subjectInput = document.getElementById('contactSubject');
      this.messageInput = document.getElementById('contactMessage');

      this.nameError = document.getElementById('nameError');
      this.emailError = document.getElementById('emailError');
      this.subjectError = document.getElementById('subjectError');
      this.messageError = document.getElementById('messageError');
      this.feedback = document.getElementById('formFeedback');

      if (!this.form) return;

      this.form.addEventListener('submit', (e) => this.onSubmit(e));
    }

    validateEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    clearErrors() {
      [this.nameError, this.emailError, this.subjectError, this.messageError].forEach((err) => {
        if (err) err.textContent = '';
      });
      if (this.feedback) {
        this.feedback.style.display = 'none';
        this.feedback.textContent = '';
        this.feedback.className = 'form-feedback';
      }
    }

    onSubmit(e) {
      e.preventDefault();
      this.clearErrors();

      let isValid = true;
      const name = (this.nameInput ? this.nameInput.value : '').trim();
      const email = (this.emailInput ? this.emailInput.value : '').trim();
      const subject = (this.subjectInput ? this.subjectInput.value : '').trim();
      const message = (this.messageInput ? this.messageInput.value : '').trim();

      if (!name) {
        if (this.nameError) this.nameError.textContent = 'Please enter your full name.';
        isValid = false;
      }

      if (!email) {
        if (this.emailError) this.emailError.textContent = 'Please enter your email address.';
        isValid = false;
      } else if (!this.validateEmail(email)) {
        if (this.emailError) this.emailError.textContent = 'Please provide a valid email format.';
        isValid = false;
      }

      if (!subject) {
        if (this.subjectError) this.subjectError.textContent = 'Please provide an inquiry subject.';
        isValid = false;
      }

      if (!message || message.length < 10) {
        if (this.messageError) this.messageError.textContent = 'Message must contain at least 10 characters.';
        isValid = false;
      }

      if (!isValid) {
        luxuryAudio.playTone(260, 0.15, 'sawtooth', 0.04);
        return;
      }

      // Success: Play chime and launch real mailto pre-fill
      luxuryAudio.playChime(659, 0.3, 'sine');

      if (this.feedback) {
        this.feedback.style.display = 'block';
        this.feedback.className = 'form-feedback is-success';
        this.feedback.textContent = 'Preparing email dispatch to boyakalyan09@gmail.com. Launching your email client...';
      }

      const mailtoUrl = `mailto:boyakalyan09@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`From: ${name} (${email})\n\nMessage:\n${message}`)}`;

      setTimeout(() => {
        window.location.href = mailtoUrl;
        this.form.reset();
      }, 700);
    }
  }

  /* ==========================================================================
     12. GSAP SCROLLTRIGGER EDITORIAL REVEALS
     Subtle, buttery soft reveals on all .gsap-reveal elements
     ========================================================================== */
  function initScrollReveals() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || prefersReducedMotion) {
      // Fallback: make all elements immediately visible
      document.querySelectorAll('.gsap-reveal').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const revealElements = document.querySelectorAll('.gsap-reveal');
    revealElements.forEach((el) => {
      gsap.fromTo(el,
        {
          y: 35,
          opacity: 0
        },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none none'
          }
        }
      );
    });
  }

  /* ==========================================================================
     13. MASTER INITIALIZATION
     ========================================================================== */
  function initializeApp() {
    new CinematicIntroController();
    new LuxuryThreeScene();
    new Portrait3DTilt();
    new KineticRoleRotator();
    new LuxuryEditorialCursor();
    new NavigationController();
    new SkillsMatrixFilter();
    new DetailModalController();
    new EmailCopyController();
    new ContactFormController();
    initScrollReveals();

    console.log(
      '%c BOYA KALYAN %c LUXURY EDITORIAL 3D PORTFOLIO %c\nSathyabama University (2025â€“2029) Â· B.Tech CSE (AI & ML)\nOASIS INFOBYTE Internship Level 1 Task 2',
      'background: #1C1C1E; color: #FFFFFF; font-weight: bold; padding: 4px 8px; border-radius: 4px 0 0 4px;',
      'background: #C7A66A; color: #1C1C1E; font-weight: bold; padding: 4px 8px; border-radius: 0 4px 4px 0;',
      'color: #666666; font-size: 11px; padding-top: 4px;'
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
  } else {
    initializeApp();
  }
})();
