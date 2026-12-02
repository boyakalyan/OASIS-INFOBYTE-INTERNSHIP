/**
 * Nexa AI — script.js
 * Mobile nav · sticky header · active link · scroll reveal · form handling
 */

document.addEventListener('DOMContentLoaded', () => {
  const navbar      = document.getElementById('navbar');
  const navToggle   = document.getElementById('navToggle');
  const navMenu     = document.getElementById('navMenu');
  const navLinks    = document.querySelectorAll('.nav-link');
  const sections    = document.querySelectorAll('section[id]');
  const contactForm = document.getElementById('contactForm');

  /* ---- Mobile nav ---- */
  navToggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    navToggle.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  const closeMenu = () => {
    navMenu.classList.remove('open');
    navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  navLinks.forEach(link => link.addEventListener('click', closeMenu));

  document.addEventListener('click', (e) => {
    if (navMenu.classList.contains('open') &&
        !navMenu.contains(e.target) &&
        !navToggle.contains(e.target)) {
      closeMenu();
    }
  });

  /* ---- Sticky navbar ---- */
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Active link tracking ---- */
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      }
    });
  }, { rootMargin: '-30% 0px -50% 0px' });

  sections.forEach(s => sectionObserver.observe(s));

  /* ---- Scroll reveal ---- */
  const revealTargets = document.querySelectorAll(
    '.feature-card, .testimonial, .about-content, .about-side, ' +
    '.contact-info, .contact-form, .section-intro, .about-layout'
  );
  revealTargets.forEach(el => el.classList.add('reveal'));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.1 });

  revealTargets.forEach(el => revealObserver.observe(el));

  /* ---- Contact form ---- */
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name    = document.getElementById('name').value.trim();
    const email   = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();

    if (!name || !email || !message) {
      alert('Please fill in all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Please enter a valid email address.');
      return;
    }

    contactForm.innerHTML =
      '<div class="form-success show">' +
        '<div class="form-success-icon">✓</div>' +
        '<h3 class="form-success-title">Message sent!</h3>' +
        '<p class="form-success-text">Thanks, ' + name + '. We\'ll reply to <strong>' + email + '</strong> soon.</p>' +
      '</div>';
  });
});
