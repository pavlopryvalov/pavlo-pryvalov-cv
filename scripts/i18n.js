/* i18n.js — language loading, application, and switching.
   Translations are flat-ish JSON keyed by dotted paths (see CONTRACT §5).
   Repeating/list content lives in data/cv.json, not here. */

const SUPPORTED = ['en', 'uk'];
const STORAGE_KEY = 'cv-lang';
const DEFAULT_LANG = 'en';

/** Resolve a dotted path ("about.p1") against a nested-or-flat dict. */
function resolveKey(dict, key) {
  if (!dict) return undefined;
  // Direct flat hit first (keys may be literal dotted strings).
  if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  // Fall back to nested traversal.
  return key.split('.').reduce((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) return acc[part];
    return undefined;
  }, dict);
}

/** Fetch translation dict for a language. Returns {} on failure. */
export async function loadTranslations(lang) {
  const safe = SUPPORTED.includes(lang) ? lang : DEFAULT_LANG;
  try {
    const res = await fetch(`i18n/${safe}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[i18n] Failed to load translations for "${safe}":`, err);
    return {};
  }
}

/** Apply a translation dict to all [data-i18n] / [data-i18n-aria] elements. */
export function applyTranslations(dict) {
  if (!dict) return;

  // textContent for [data-i18n]
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (!key) return;
    const value = resolveKey(dict, key);
    if (typeof value === 'string') {
      // <title>/<meta> live in <head>; textContent is correct for title,
      // but <meta> needs its content attribute set instead.
      if (el.tagName === 'META') {
        el.setAttribute('content', value);
      } else {
        el.textContent = value;
      }
    }
    // Missing key -> leave existing markup text in place (silent fallback).
  });

  // aria-label for [data-i18n-aria]
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (!key) return;
    const value = resolveKey(dict, key);
    if (typeof value === 'string') el.setAttribute('aria-label', value);
  });
}

/** Current language from <html lang> (boot.js set it pre-paint). */
export function getLang() {
  const lang = document.documentElement.getAttribute('lang');
  return SUPPORTED.includes(lang) ? lang : DEFAULT_LANG;
}

/** Persist + reflect a language choice and notify subscribers. */
export function setLang(lang) {
  const next = SUPPORTED.includes(lang) ? lang : DEFAULT_LANG;

  document.documentElement.setAttribute('lang', next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch (_) {
    /* storage may be unavailable; ignore. */
  }

  // Reflect active state on the language switch buttons.
  document.querySelectorAll('.lang-switch__btn').forEach((btn) => {
    const isActive = btn.getAttribute('data-lang') === next;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  // Notify the rest of the app (main.js listens to re-apply + re-render).
  document.dispatchEvent(new CustomEvent('cv:langchange', { detail: { lang: next } }));

  return next;
}
