/* theme.js — wires the theme toggle. Initial theme is already set by boot.js;
   this only flips and persists on user interaction. CSS handles icon swapping. */

const STORAGE_KEY = 'cv-theme';
const THEME_COLORS = { dark: '#0b0d12', light: '#ffffff' };

function getCurrentTheme() {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'light' ? 'light' : 'dark';
}

function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch (_) {
    /* storage may be unavailable; ignore. */
  }

  // Keep the browser UI chrome color in sync (optional nicety).
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && THEME_COLORS[next]) meta.setAttribute('content', THEME_COLORS[next]);
}

/** Wire #theme-toggle to flip data-theme between dark/light. */
export function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;

  toggle.addEventListener('click', () => {
    const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });
}
