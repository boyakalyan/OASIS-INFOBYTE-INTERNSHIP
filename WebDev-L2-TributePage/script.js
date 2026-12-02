/**
 * APJ Abdul Kalam — Premium Tribute Website
 * script.js — Vanilla JS, zero dependencies
 *
 * Modules:
 *  1. Intro Animation
 *  2. Scroll Progress Bar
 *  3. Navigation (scroll state + active link + mobile menu)
 *  4. Scroll Reveal (IntersectionObserver)
 *  5. Quote Carousel
 *  6. Hero Parallax
 *  7. Back-to-top
 *  8. Keyboard Accessibility
 */

(function () {
  'use strict';

  /* ─── UTILITY ─────────────────────────────────────────────── */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /* ================================================================
     1. INTRO ANIMATION
  ================================================================ */
  (function initIntro() {
    const intro = $('#intro');
    const skipBtn = $('#skipIntro');
    if (!intro) return;

    function dismissIntro() {
      intro.classList.add('intro-hidden');
      // After transition, fully hide from accessibility tree
      intro.addEventListener(
        'transitionend',
        () => {
          intro.setAttribute('hidden', '');
          intro.setAttribute('aria-hidden', 'true');
        },
        { once: true }
      );
    }

    // Auto-dismiss after 3.5 s
    const autoTimer = setTimeout(dismissIntro, 3500);

    // Skip button
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        clearTimeout(autoTimer);
        dismissIntro();
      });
    }

    // If reduced motion: dismiss immediately
    if (prefersReducedMotion) {
      clearTimeout(autoTimer);
      dismissIntro();
    }
  })();

  /* ================================================================
     2. SCROLL PROGRESS BAR
  ================================================================ */
  (function initScrollProgress() {
    const bar = $('#scrollProgress');
    if (!bar) return;

    function updateBar() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = pct.toFixed(1) + '%';
      bar.setAttribute('aria-valuenow', Math.round(pct));
    }

    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();
  })();

  /* ================================================================
     3. NAVIGATION
  ================================================================ */
  (function initNav() {
    const header = $('#siteHeader');
    const hamburger = $('#hamburger');
    const navMenu = $('#navMenu');
    const navLinks = $$('.nav-link');
    const sections = $$('section[id], main[id]');

    // Scroll state — add .scrolled class after threshold
    function onNavScroll() {
      if (window.scrollY > 60) {
        header && header.classList.add('scrolled');
      } else {
        header && header.classList.remove('scrolled');
      }
    }
    window.addEventListener('scroll', onNavScroll, { passive: true });
    onNavScroll();

    // Mobile hamburger menu
    if (hamburger && navMenu) {
      hamburger.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('nav-open');
        hamburger.setAttribute('aria-expanded', isOpen.toString());
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });

      // Close on nav link click
      navLinks.forEach((link) => {
        link.addEventListener('click', closeMenu);
      });

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (
          navMenu.classList.contains('nav-open') &&
          !navMenu.contains(e.target) &&
          e.target !== hamburger &&
          !hamburger.contains(e.target)
        ) {
          closeMenu();
        }
      });
    }

    function closeMenu() {
      navMenu && navMenu.classList.remove('nav-open');
      hamburger && hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    // Active nav link via IntersectionObserver
    const sectionIds = navLinks
      .map((l) => l.getAttribute('href'))
      .filter((h) => h && h.startsWith('#'))
      .map((h) => h.slice(1));

    const targetSections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (targetSections.length && 'IntersectionObserver' in window) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              navLinks.forEach((l) => l.classList.remove('active'));
              const active = navLinks.find(
                (l) => l.getAttribute('href') === '#' + entry.target.id
              );
              if (active) active.classList.add('active');
            }
          });
        },
        { rootMargin: '-40% 0px -55% 0px' }
      );

      targetSections.forEach((sec) => navObserver.observe(sec));
    }
  })();

  /* ================================================================
     4. SCROLL REVEAL (IntersectionObserver)
  ================================================================ */
  (function initReveal() {
    const reveals = $$('[data-reveal]');
    if (!reveals.length) return;

    // If reduced motion, reveal everything immediately
    if (prefersReducedMotion) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  })();

  /* ================================================================
     5. QUOTE CAROUSEL
  ================================================================ */
  (function initCarousel() {
    const slides = $$('.carousel-slide');
    const dots = $$('.carousel-dot');
    const prevBtn = $('#prevQuote');
    const nextBtn = $('#nextQuote');
    if (!slides.length) return;

    let current = 0;
    let autoTimer = null;

    function goTo(index) {
      slides[current].classList.remove('active');
      dots[current] && dots[current].classList.remove('active');

      current = (index + slides.length) % slides.length;

      slides[current].classList.add('active');
      dots[current] && dots[current].classList.add('active');

      // Update aria labels
      dots.forEach((dot, i) => {
        dot.setAttribute('aria-pressed', (i === current).toString());
      });
    }

    function startAuto() {
      if (prefersReducedMotion) return;
      autoTimer = setInterval(() => goTo(current + 1), 5000);
    }

    function resetAuto() {
      clearInterval(autoTimer);
      startAuto();
    }

    prevBtn &&
      prevBtn.addEventListener('click', () => {
        goTo(current - 1);
        resetAuto();
      });

    nextBtn &&
      nextBtn.addEventListener('click', () => {
        goTo(current + 1);
        resetAuto();
      });

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        goTo(i);
        resetAuto();
      });
    });

    // Keyboard left/right on carousel
    const carousel = $('.carousel');
    if (carousel) {
      carousel.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { goTo(current - 1); resetAuto(); }
        if (e.key === 'ArrowRight') { goTo(current + 1); resetAuto(); }
      });
    }

    // Pause on hover
    if (carousel) {
      carousel.addEventListener('mouseenter', () => clearInterval(autoTimer));
      carousel.addEventListener('mouseleave', startAuto);
    }

    startAuto();
  })();

  /* ================================================================
     6. HERO PARALLAX (subtle)
  ================================================================ */
  (function initParallax() {
    if (prefersReducedMotion) return;

    const portrait = $('#heroPortrait');
    if (!portrait) return;

    let ticking = false;

    function applyParallax() {
      const scrollY = window.scrollY;
      // Only apply while hero is visible (first ~100vh)
      if (scrollY < window.innerHeight * 1.5) {
        portrait.style.transform = 'translateY(' + (scrollY * 0.06).toFixed(1) + 'px)';
      }
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(applyParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  })();

  /* ================================================================
     7. BACK TO TOP
  ================================================================ */
  (function initBackToTop() {
    const btn = $('.back-to-top');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  })();

  /* ================================================================
     8. KEYBOARD ACCESSIBILITY
  ================================================================ */
  (function initKeyboard() {
    // Escape closes mobile menu
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const navMenu = $('#navMenu');
        const hamburger = $('#hamburger');
        if (navMenu && navMenu.classList.contains('nav-open')) {
          navMenu.classList.remove('nav-open');
          hamburger && hamburger.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
          hamburger && hamburger.focus();
        }
      }
    });
  })();

})();
