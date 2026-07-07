/* main.js — ES module entry point. Orchestrates theme, i18n, render, animations.
   Keeps the console clean on the happy path; guards all async with try/catch. */

import { initTheme } from './theme.js';
import { loadTranslations, applyTranslations, getLang, setLang } from './i18n.js';
import { loadData, renderAll, initFilters, applyBookingLinks } from './render.js';
import { initAnimations, scanReveals } from './animations.js';
import { initBookingAnalytics } from './analytics.js';

/** Load translations for a lang and apply them; re-render lists. */
async function applyLanguage(lang) {
  const dict = await loadTranslations(lang);
  applyTranslations(dict);
  renderAll(lang);
  // Newly-rendered .reveal nodes need to be (re)observed.
  scanReveals();
}

/** Wire the EN/UA language switch buttons. */
function initLangSwitch() {
  document.querySelectorAll('.lang-switch__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      if (lang && lang !== getLang()) setLang(lang); // fires 'cv:langchange'
    });
  });

  // React to any language change (button click or programmatic).
  document.addEventListener('cv:langchange', (e) => {
    const lang = e.detail?.lang || getLang();
    applyLanguage(lang).catch((err) =>
      console.error('[main] Failed to apply language change:', err)
    );
  });
}

async function boot() {
  const lang = getLang(); // boot.js already set <html lang>

  // 1) Theme toggle (initial theme already applied pre-paint by boot.js).
  initTheme();

  // 2) Reflect the initial language on the switch buttons (no event needed).
  setLang(lang);

  // 3) Load data + translations in parallel.
  const [, dict] = await Promise.all([loadData(), loadTranslations(lang)]);

  // 4) Apply static text + render all data-driven lists.
  applyTranslations(dict);
  renderAll(lang);

  // 5) Point the "Book a meet" CTAs at the configured booking URL.
  applyBookingLinks();

  // 6) Wire project filter chips (delegated; survives re-renders).
  initFilters();

  // 7) Interactions + reveal animations (after first render so cards exist).
  initAnimations();

  // 8) Booking conversion analytics (view → click → completed).
  initBookingAnalytics();

  // 9) Language switching.
  initLangSwitch();
}

// Module scripts are deferred, so the DOM is parsed by now; still guard.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    boot().catch((err) => console.error('[main] Boot failed:', err));
  });
} else {
  boot().catch((err) => console.error('[main] Boot failed:', err));
}
