/* analytics.js — lightweight, provider-agnostic conversion tracking for the
   "Book a meet" funnel: view → click → completed.

   It forwards every event to GA4 / Google Tag Manager if present
   (window.gtag / window.dataLayer) AND always keeps a local funnel tally in
   localStorage, so tracking works even before any analytics provider is wired
   up. Inspect the funnel anytime from the browser console:

       cvAnalytics.report()

   Events:
     book_view      — the booking block scrolled into view (once per session)
     book_click     — a "Book a meet" button was clicked  { source }
     book_return    — user came back to the tab after clicking out (soft signal)
     book_completed — scheduler redirected back with ?booked=1 (real conversion)
*/

const LS_KEY = 'cv-analytics';
const SESSION_KEY = 'cv-analytics-session';

function loadTally() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveTally(t) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(t));
  } catch {
    /* storage unavailable — non-fatal */
  }
}

/** Fire an analytics event to every available sink. */
export function track(name, props = {}) {
  // 1) GA4 (gtag.js)
  if (typeof window.gtag === 'function') window.gtag('event', name, props);
  // 2) Google Tag Manager dataLayer
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...props });
  // 3) Local funnel tally — works with no provider at all
  const t = loadTally();
  t[name] = (t[name] || 0) + 1;
  saveTally(t);
  // 4) Debug (kept at debug level so the console stays clean by default)
  if (window.console && console.debug) console.debug('[analytics]', name, props);
}

/** True only the first time `key` is seen in this browser session. */
function firstThisSession(key) {
  try {
    const seen = JSON.parse(sessionStorage.getItem(SESSION_KEY)) || {};
    if (seen[key]) return false;
    seen[key] = 1;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(seen));
    return true;
  } catch {
    return true;
  }
}

/** Wire the full booking funnel. Call once after the DOM/render is ready. */
export function initBookingAnalytics() {
  const section = document.getElementById('book');
  const ctas = [...document.querySelectorAll('[data-book-cta]')];

  // VIEW — fire once when the booking block enters the viewport.
  if (section && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            if (firstThisSession('book_view')) track('book_view');
            obs.disconnect();
          }
        });
      },
      { threshold: 0.4 }
    );
    io.observe(section);
  }

  // CLICK — on every booking CTA; record which placement drove it.
  let clickedOut = false;
  ctas.forEach((el) => {
    el.addEventListener('click', () => {
      clickedOut = true;
      track('book_click', { source: el.dataset.bookSource || 'unknown' });
    });
  });

  // RETURN — soft signal: user comes back to the tab after clicking out.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && clickedOut) {
      clickedOut = false;
      track('book_return');
    }
  });

  // COMPLETED — a scheduler (Cal.com / Calendly) redirected back with ?booked=1.
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('booked') === '1') {
      track('book_completed');
      url.searchParams.delete('booked');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  } catch {
    /* URL parsing unavailable — ignore */
  }
}

/** Console helper: print the local funnel counts and conversion rates. */
export function report() {
  const t = loadTally();
  const view = t.book_view || 0;
  const click = t.book_click || 0;
  const done = t.book_completed || 0;
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '—');
  const out = {
    views: view,
    clicks: click,
    completed: done,
    'view → click': pct(click, view),
    'click → completed': pct(done, click),
    'view → completed': pct(done, view),
  };
  if (window.console && console.table) console.table(out);
  return out;
}

// Tiny console API for the site owner.
if (typeof window !== 'undefined') {
  window.cvAnalytics = { track, report };
}
