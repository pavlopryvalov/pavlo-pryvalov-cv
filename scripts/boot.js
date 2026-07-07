/* boot.js — runs in <head> before paint to prevent theme/lang flash (FOUC).
   Classic script (no modules). Keep tiny and synchronous. */
(function () {
  try {
    var root = document.documentElement;

    // Theme: localStorage -> prefers-color-scheme -> default 'dark'
    var storedTheme = localStorage.getItem('cv-theme');
    var theme;
    if (storedTheme === 'light' || storedTheme === 'dark') {
      theme = storedTheme;
    } else {
      var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
      theme = prefersLight ? 'light' : 'dark';
    }
    root.setAttribute('data-theme', theme);

    // Language: localStorage -> navigator.language -> default 'en'
    var storedLang = localStorage.getItem('cv-lang');
    var lang;
    if (storedLang === 'en' || storedLang === 'uk') {
      lang = storedLang;
    } else {
      var nav = (navigator.language || 'en').toLowerCase();
      lang = nav.indexOf('uk') === 0 ? 'uk' : 'en';
    }
    root.setAttribute('lang', lang);
  } catch (e) {
    /* localStorage may be unavailable; defaults in HTML stand. */
  }
})();
