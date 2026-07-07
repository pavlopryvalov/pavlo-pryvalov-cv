/* animations.js — reveal-on-scroll, smooth in-page scrolling, mobile nav,
   header shadow, and optional GSAP enhancements. Everything degrades
   gracefully without GSAP and honors prefers-reduced-motion. */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEADER_SELECTOR = '#site-header';

let revealObserver = null;

/* ----------------------------- reveal-on-scroll ------------------------- */

/** Reveal all .reveal elements immediately (reduced-motion / no IO support). */
function revealAllImmediately() {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}

/** Create (once) the IntersectionObserver used for reveals. */
function ensureRevealObserver() {
  if (revealObserver || REDUCED_MOTION || !('IntersectionObserver' in window)) return;
  revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target); // reveal once
        }
      });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
  );
}

/**
 * Observe any not-yet-revealed .reveal elements. Safe to call repeatedly
 * after dynamic renders. Falls back to immediate reveal when appropriate.
 */
export function scanReveals() {
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    revealAllImmediately();
    return;
  }
  ensureRevealObserver();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
    // Robustness: elements already within the viewport are revealed right away
    // (they still fade in via the CSS transition). This guarantees above-the-fold
    // content is never left hidden if the initial IntersectionObserver
    // notification is delayed/throttled. Below-the-fold elements animate on scroll.
    const rect = el.getBoundingClientRect();
    if (rect.top < vh && rect.bottom > 0) {
      el.classList.add('is-visible');
    } else {
      revealObserver.observe(el);
    }
  });
}

/* ----------------------------- smooth scroll ---------------------------- */

function headerOffset() {
  const header = document.querySelector(HEADER_SELECTOR);
  return header ? header.offsetHeight : 0;
}

/**
 * JS smooth-scroll fallback for in-page anchors that accounts for the sticky
 * header. We always preventDefault + scroll manually so the header offset is
 * applied consistently (avoids double-handling vs. CSS scroll-behavior).
 */
function initSmoothScroll() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    const target = document.getElementById(hash.slice(1));
    if (!target) return; // let the browser handle unknown anchors

    e.preventDefault();

    const top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset();
    window.scrollTo({
      top: Math.max(0, top),
      behavior: REDUCED_MOTION ? 'auto' : 'smooth',
    });

    // Move focus for accessibility without an extra visible jump.
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

/* ------------------------------- mobile nav ----------------------------- */

function initMobileNav() {
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;

  const open = () => {
    menu.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  const isOpen = () => menu.classList.contains('is-open');

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    isOpen() ? close() : open();
  });

  // Close when a nav link is chosen.
  menu.addEventListener('click', (e) => {
    if (e.target.closest('.nav__link')) close();
  });

  // Close on outside click.
  document.addEventListener('click', (e) => {
    if (!isOpen()) return;
    if (!menu.contains(e.target) && !toggle.contains(e.target)) close();
  });

  // Close on Escape.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      close();
      toggle.focus();
    }
  });
}

/* ----------------------------- header on scroll ------------------------- */

function initHeaderScroll() {
  const header = document.querySelector(HEADER_SELECTOR);
  if (!header) return;

  let ticking = false;
  const update = () => {
    header.classList.toggle('is-scrolled', window.pageYOffset > 10);
    ticking = false;
  };

  update(); // set initial state (e.g. on reload mid-page)
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}

/* ------------------------------- GSAP extras ---------------------------- */

/** Subtle, fully-optional enhancements. No-op without GSAP / with reduced motion.
 *  IMPORTANT: never touch opacity here — the hero entrance is owned by the CSS
 *  `.reveal` + IntersectionObserver path, which always reaches a visible state.
 *  GSAP is used only for transform-only flourishes that can never hide content. */
function initGsapEnhancements() {
  if (REDUCED_MOTION || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Transform-only parallax drift on the decorative hero device. Safe: it only
  // moves the element on scroll and never affects opacity/layout.
  const device = document.querySelector('.hero__photo-frame');
  if (device) {
    gsap.to(device, {
      yPercent: 10,
      ease: 'none',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }
}

/* ------------------------------ orchestration --------------------------- */

/** Initialize all interactive/animation behaviors. Call once after first render. */
export function initAnimations() {
  if (REDUCED_MOTION) {
    revealAllImmediately();
  } else {
    scanReveals();
  }
  initSmoothScroll();
  initMobileNav();
  initHeaderScroll();
  initGsapEnhancements();
}
