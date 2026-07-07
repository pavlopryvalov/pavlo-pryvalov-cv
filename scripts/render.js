/* render.js — fetches data/cv.json once, renders all list sections using the
   current language, and owns the project filter logic.
   Emits the exact class names from CONTRACT §4. */

import { getLang } from './i18n.js';

let cvData = null;       // cached cv.json
let activeFilter = 'all'; // current project filter tag

/* ----------------------------- data loading ----------------------------- */

/** Fetch + cache data/cv.json. Returns the data object (or null on failure). */
export async function loadData() {
  if (cvData) return cvData;
  try {
    const res = await fetch('data/cv.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cvData = await res.json();
    return cvData;
  } catch (err) {
    console.error('[render] Failed to load data/cv.json:', err);
    cvData = null;
    return null;
  }
}

/** Point every [data-book-cta] element at the configured booking URL. */
export function applyBookingLinks() {
  const url = cvData?.booking?.url;
  if (!url) return;
  document.querySelectorAll('[data-book-cta]').forEach((el) => {
    el.setAttribute('href', url);
  });
}

/* ------------------------------- helpers -------------------------------- */

/** Pick a bilingual field for the current lang, with graceful fallbacks. */
function localize(field, lang) {
  if (field == null) return '';
  if (typeof field === 'string') return field;
  if (typeof field === 'object') return field[lang] ?? field.en ?? field.uk ?? '';
  return String(field);
}

/** Build a lightweight badge/social icon: first letter fallback. */
function iconFallback(label) {
  const span = document.createElement('span');
  span.className = 'badge__icon';
  span.setAttribute('aria-hidden', 'true');
  span.textContent = (label || '?').trim().charAt(0).toUpperCase();
  return span;
}

/* Inline SVG icon paths (24x24, currentColor) used for the tinted contact
   buttons in the footer. Keyed by the `icon` slug in data/cv.json. */
const SOCIAL_ICONS = {
  email:
    'M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6zm-2 0l-8 5-8-5h16zm0 12H4V8l8 5 8-5v10z',
  phone:
    'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
  github:
    'M12 .5C5.37.5 0 5.78 0 12.29c0 5.2 3.44 9.6 8.21 11.16.6.11.82-.25.82-.56 0-.28-.01-1.02-.02-2-3.34.72-4.04-1.61-4.04-1.61-.55-1.37-1.34-1.74-1.34-1.74-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.22 1.84 1.22 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.58-2.67-.3-5.47-1.31-5.47-5.84 0-1.29.47-2.34 1.24-3.17-.12-.3-.54-1.52.12-3.16 0 0 1.01-.32 3.3 1.21a11.6 11.6 0 016 0c2.29-1.53 3.3-1.21 3.3-1.21.66 1.64.24 2.86.12 3.16.77.83 1.24 1.88 1.24 3.17 0 4.54-2.81 5.53-5.49 5.83.43.37.81 1.1.81 2.22 0 1.61-.01 2.9-.01 3.29 0 .31.21.68.82.56A12.01 12.01 0 0024 12.29C24 5.78 18.63.5 12 .5z',
  linkedin:
    'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 110-4.12 2.06 2.06 0 010 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.78C.8 0 0 .78 0 1.75v20.5C0 23.22.8 24 1.78 24h20.44c.98 0 1.78-.78 1.78-1.75V1.75C24 .78 23.2 0 22.22 0z',
  telegram:
    'M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z',
  twitter:
    'M18.9 1.2h3.68l-8.04 9.19L24 22.8h-7.4l-5.8-7.58L4.16 22.8H.47l8.6-9.83L0 1.2h7.6l5.24 6.93L18.9 1.2zm-1.3 19.4h2.04L6.49 3.3H4.3L17.6 20.6z',
  notion:
    'M4.5 3.6l13-1c1.6-.13 2 .04 3 .77l2.55 1.8c.68.5.9.64.9 1.18v13.9c0 1-.36 1.6-1.63 1.68l-15.1.92c-.95.04-1.4-.1-1.9-.73L2.4 20.1c-.54-.72-.77-1.26-.77-1.9V5.2c0-.82.36-1.5 1.5-1.6zm.94 1.8c-.27.04-.36.27-.18.45l1.55 1.4c.36.32.5.36 1.18.32l13-.77c.27-.04.18-.27 0-.4L21.3 6.4c-.27-.18-.63-.4-1.36-.36l-14.5.77zm.4 2.9v13.1c0 .73.36 1 1.18.95l14.3-.82c.82-.04.9-.55.9-1.13V7.5c0-.59-.22-.9-.73-.86l-14.9.86c-.55.04-.77.32-.77.86z',
};

/** Build a tinted, icon-only social/contact link button (accessible). */
function buildSocialIcon(slug) {
  const path = SOCIAL_ICONS[slug];
  if (!path) return null;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('d', path);
  svg.appendChild(p);
  return svg;
}

/* Brand/tech icon paths (24x24, currentColor) for the skills blocks. Sourced
   from Simple Icons; keyed by the `icon` slug in data/cv.json. Only well-known
   marks are iconised — everything else renders as a clean text pill. */
const TECH_ICONS = {
  swift:
    'M17.09 0H4.5C1.68 0 0 1.68 0 4.5v15C0 22.32 1.68 24 4.5 24h15c2.82 0 4.5-1.68 4.5-4.5v-15C24 1.68 22.32 0 19.5 0h-2.41zm.14 18.86c-2.39 1.38-5.68 1.52-8.99.1A13.6 13.6 0 0 1 2.5 14.4c.67.5 1.46.9 2.3 1.22 3.37 1.55 6.73 1.44 9.1 0-3.37-2.59-6.24-5.95-8.37-8.7-.45-.45-.78-1-1.12-1.51 2.58 2.36 6.68 5.33 8.14 6.17-3.08-3.26-5.83-7.28-5.7-7.15 4.88 4.9 9.42 7.68 9.42 7.68.16.09.25.16.34.23.09-.22.16-.45.23-.7.78-2.83-.09-6.06-2.03-8.72 4.48 2.7 7.15 7.78 6.03 12.03-.03.11-.06.22-.1.32 1.96 2.46 1.43 5.06 1.18 4.56-1.06-2.08-3.03-1.44-4.03-.94z',
  figma:
    'M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z',
  firebase:
    'M19.455 8.369c-.538-.748-1.778-2.285-3.681-4.569-.826-.991-1.535-1.832-1.884-2.245a146 146 0 0 0-.488-.576l-.207-.245-.113-.133-.022-.032-.01-.005L12.57 0l-.609.488c-1.555 1.246-2.828 2.851-3.681 4.64-.523 1.064-.864 2.105-1.043 3.176-.047.241-.088.489-.121.738-.209-.017-.421-.028-.632-.033-.018-.001-.035-.002-.059-.003a7.46 7.46 0 0 0-2.28.274l-.317.089-.163.286c-.765 1.342-1.198 2.869-1.252 4.416-.07 2.01.477 3.954 1.583 5.625 1.082 1.633 2.61 2.882 4.42 3.611l.236.095.071.025.003-.001a9.59 9.59 0 0 0 2.941.568q.171.006.342.006c1.273 0 2.513-.249 3.69-.742l.008.004.313-.145a9.63 9.63 0 0 0 3.927-3.335c1.01-1.49 1.577-3.234 1.641-5.042.075-2.161-.643-4.304-2.133-6.371m-7.083 6.695c.328 1.244.264 2.44-.191 3.558-1.135-1.12-1.967-2.352-2.475-3.665-.543-1.404-.87-2.74-.974-3.975.48.157.922.366 1.315.622 1.132.737 1.914 1.902 2.325 3.461zm.207 6.022c.482.368.99.712 1.513 1.028-.771.21-1.565.302-2.369.273a8 8 0 0 1-.373-.022c.458-.394.869-.823 1.228-1.279zm1.347-6.431c-.516-1.957-1.527-3.437-3.002-4.398-.647-.421-1.385-.741-2.194-.95.011-.134.026-.268.043-.4.014-.113.03-.216.046-.313.133-.689.332-1.37.589-2.025.099-.25.206-.499.321-.74l.004-.008c.177-.358.376-.719.61-1.105l.092-.152-.003-.001c.544-.851 1.197-1.627 1.942-2.311l.288.341c.672.796 1.304 1.548 1.878 2.237 1.291 1.549 2.966 3.583 3.612 4.48 1.277 1.771 1.893 3.579 1.83 5.375-.049 1.395-.461 2.755-1.195 3.933-.694 1.116-1.661 2.05-2.8 2.708-.636-.318-1.559-.839-2.539-1.599.79-1.575.952-3.28.479-5.072zm-2.575 5.397c-.725.939-1.587 1.55-2.09 1.856-.081-.029-.163-.06-.243-.093l-.065-.026c-1.49-.616-2.747-1.656-3.635-3.01-.907-1.384-1.356-2.993-1.298-4.653.041-1.19.338-2.327.882-3.379.316-.07.638-.114.96-.131l.084-.002c.162-.003.324-.003.478 0 .227.011.454.035.677.07.073 1.513.445 3.145 1.105 4.852.637 1.644 1.694 3.162 3.144 4.515z',
  claude:
    'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z',
  openai:
    'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z',
  githubcopilot:
    'M23.922 16.997C23.061 18.492 18.063 22.02 12 22.02 5.937 22.02.939 18.492.078 16.997A.641.641 0 0 1 0 16.741v-2.869a.883.883 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.098 10.098 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952C7.255 2.937 9.248 1.98 11.978 1.98c2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.841.841 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256Zm-11.75-5.992h-.344a4.359 4.359 0 0 1-.355.508c-.77.947-1.918 1.492-3.508 1.492-1.725 0-2.989-.359-3.782-1.259a2.137 2.137 0 0 1-.085-.104L4 11.746v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.359 4.359 0 0 1-.355-.508Zm2.328 3.25c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm-5 0c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm3.313-6.185c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z',
  apollographql:
    'M12 0C5.372 0 0 5.373 0 12c0 6.628 5.372 12 12 12 6.627 0 12-5.372 12-12a12.014 12.014 0 0 0-.473-3.343.6.6 0 0 0-1.127.409A10.73 10.73 0 0 1 22.8 12 10.73 10.73 0 0 1 19.637 19.637 10.729 10.729 0 0 1 12 22.8 10.73 10.73 0 0 1 4.363 19.637 10.728 10.728 0 0 1 1.2 12 10.73 10.73 0 0 1 4.363 4.363 10.728 10.728 0 0 1 12 1.2c2.576 0 5.013.896 6.958 2.54a1.466 1.466 0 1 0 .862-.84A11.953 11.953 0 0 0 12 0Zm-1.44 5.88L6.36 16.782h2.63l.687-1.848h3.969l-.719-2.042h-2.613l1.7-4.691 3.024 8.58h2.631L13.47 5.88Z',
  adobeaftereffects:
    'M19.75.3H4.25C1.9.3 0 2.2 0 4.55v14.9c0 2.35 1.9 4.25 4.25 4.25h15.5c2.35 0 4.25-1.9 4.25-4.25V4.55C24 2.2 22.1.3 19.75.3zm-7.04 16.511h-2.09c-.07.01-.14-.041-.16-.11l-.82-2.4H5.92l-.76 2.36c-.02.09-.1.15-.19.14H3.09c-.11 0-.14-.06-.11-.18L6.2 7.39c.03-.1.06-.19.1-.31.04-.21.06-.43.06-.65-.01-.05.03-.1.08-.11h2.59c.07 0 .12.03.13.08l3.65 10.25c.03.11.001.161-.1.161zm7.851-3.991c-.021.189-.031.33-.041.42-.01.07-.069.13-.14.13-.06 0-.17.01-.33.021-.159.02-.35.029-.579.029-.23 0-.471-.04-.73-.04h-3.17c.039.31.14.62.31.89.181.271.431.48.729.601.4.17.841.26 1.281.25.35-.011.699-.04 1.039-.11.311-.039.61-.119.891-.23.05-.039.08-.02.08.08v1.531c0 .039-.01.08-.021.119-.021.03-.04.051-.069.07-.32.14-.65.24-1 .3-.471.09-.94.13-1.42.12-.761 0-1.4-.12-1.92-.35-.49-.211-.921-.541-1.261-.95-.319-.39-.55-.83-.69-1.31-.14-.471-.209-.961-.209-1.461 0-.539.08-1.07.25-1.59.16-.5.41-.96.75-1.37.33-.4.739-.72 1.209-.95.471-.23 1.03-.31 1.67-.31.531-.01 1.06.09 1.55.31.41.18.77.45 1.05.8.26.34.47.72.601 1.14.129.4.189.81.189 1.22 0 .24-.01.45-.019.64zM8.54 10.73c-.1-.31-.19-.61-.29-.92s-.19-.6-.27-.89c-.08-.28-.15-.54-.22-.78h-.02c-.09.43-.2.86-.34 1.29-.15.48-.3.98-.46 1.48-.13.51-.29.98-.44 1.4h2.54c-.06-.21-.14-.46-.23-.72-.09-.27-.18-.56-.27-.86zm8.58-.29c-.55-.03-1.07.26-1.33.76-.12.23-.19.47-.22.72h2.109c.26 0 .45 0 .57-.01.08-.01.16-.03.23-.08v-.1c0-.13-.021-.25-.061-.37-.178-.56-.708-.94-1.298-.92z',
  adobeillustrator:
    'M10.53 10.73c-.1-.31-.19-.61-.29-.92-.1-.31-.19-.6-.27-.89-.08-.28-.15-.54-.22-.78h-.02c-.09.43-.2.86-.34 1.29-.15.48-.3.98-.46 1.48-.14.51-.29.98-.44 1.4h2.54c-.06-.211-.14-.46-.23-.721-.09-.269-.18-.559-.27-.859zM19.75.3H4.25C1.9.3 0 2.2 0 4.55v14.9c0 2.35 1.9 4.25 4.25 4.25h15.5c2.35 0 4.25-1.9 4.25-4.25V4.55C24 2.2 22.1.3 19.75.3zM14.7 16.83h-2.091c-.069.01-.139-.04-.159-.11l-.82-2.38H7.91l-.76 2.35c-.02.09-.1.15-.19.141H5.08c-.11 0-.14-.061-.11-.18L8.19 7.38c.03-.1.06-.21.1-.33.04-.21.06-.43.06-.65-.01-.05.03-.1.08-.11h2.59c.08 0 .12.03.13.08l3.65 10.3c.03.109 0 .16-.1.16zm3.4-.15c0 .11-.039.16-.129.16H16.01c-.1 0-.15-.061-.15-.16v-7.7c0-.1.041-.14.131-.14h1.98c.09 0 .129.05.129.14v7.7zm-.209-9.03c-.231.24-.571.37-.911.35-.33.01-.65-.12-.891-.35-.23-.25-.35-.58-.34-.92-.01-.34.12-.66.359-.89.242-.23.562-.35.892-.35.391 0 .689.12.91.35.22.24.34.56.33.89.01.34-.11.67-.349.92z',
  postman:
    'M13.527.099C6.955-.744.942 3.9.099 10.473c-.843 6.572 3.8 12.584 10.373 13.428 6.573.843 12.587-3.801 13.428-10.374C24.744 6.955 20.101.943 13.527.099zm2.471 7.485a.855.855 0 0 0-.593.25l-4.453 4.453-.307-.307-.643-.643c4.389-4.376 5.18-4.418 5.996-3.753zm-4.863 4.861l4.44-4.44a.62.62 0 1 1 .847.903l-4.699 4.125-.588-.588zm.33.694l-1.1.238a.06.06 0 0 1-.067-.032.06.06 0 0 1 .01-.073l.645-.645.512.512zm-2.803-.459l1.172-1.172.879.878-1.979.426a.074.074 0 0 1-.085-.039.072.072 0 0 1 .013-.093zm-3.646 6.058a.076.076 0 0 1-.069-.083.077.077 0 0 1 .022-.046h.002l.946-.946 1.222 1.222-2.123-.147zm2.425-1.256a.228.228 0 0 0-.117.256l.203.865a.125.125 0 0 1-.211.117h-.003l-.934-.934-.294-.295 3.762-3.758 1.82-.393.874.874c-1.255 1.102-2.971 2.201-5.1 3.268zm5.279-3.428h-.002l-.839-.839 4.699-4.125a.952.952 0 0 0 .119-.127c-.148 1.345-2.029 3.245-3.977 5.091zm3.657-6.46l-.003-.002a1.822 1.822 0 0 1 2.459-2.684l-1.61 1.613a.119.119 0 0 0 0 .169l1.247 1.247a1.817 1.817 0 0 1-2.093-.343zm2.578 0a1.714 1.714 0 0 1-.271.218h-.001l-1.207-1.207 1.533-1.533c.661.72.637 1.832-.054 2.522zM18.855 6.05a.143.143 0 0 0-.053.157.416.416 0 0 1-.053.45.14.14 0 0 0 .023.197.141.141 0 0 0 .084.03.14.14 0 0 0 .106-.05.691.691 0 0 0 .087-.751.138.138 0 0 0-.194-.033z',
  notion:
    'M4.5 3.6l13-1c1.6-.13 2 .04 3 .77l2.55 1.8c.68.5.9.64.9 1.18v13.9c0 1-.36 1.6-1.63 1.68l-15.1.92c-.95.04-1.4-.1-1.9-.73L2.4 20.1c-.54-.72-.77-1.26-.77-1.9V5.2c0-.82.36-1.5 1.5-1.6zm.94 1.8c-.27.04-.36.27-.18.45l1.55 1.4c.36.32.5.36 1.18.32l13-.77c.27-.04.18-.27 0-.4L21.3 6.4c-.27-.18-.63-.4-1.36-.36l-14.5.77zm.4 2.9v13.1c0 .73.36 1 1.18.95l14.3-.82c.82-.04.9-.55.9-1.13V7.5c0-.59-.22-.9-.73-.86l-14.9.86c-.55.04-.77.32-.77.86z',
  jira:
    'M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.001 1.001 0 0 0 23.013 0Z',
  slack:
    'M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z',
};

/** Build a tech brand glyph (inline SVG, currentColor) or null for unknown slugs. */
function buildTechIcon(slug) {
  const path = TECH_ICONS[slug];
  if (!path) return null;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('d', path);
  svg.appendChild(p);
  return svg;
}

function clear(node) {
  if (node) node.replaceChildren();
}

/* ------------------------------- sections ------------------------------- */

/** Tech stack -> <li class="badge" data-tech="..">. */
export function renderStack(lang = getLang()) {
  const grid = document.getElementById('stack-grid');
  if (!grid || !cvData?.stack) return;
  clear(grid);

  const frag = document.createDocumentFragment();
  cvData.stack.forEach((tech) => {
    const li = document.createElement('li');
    li.className = 'badge reveal';
    li.setAttribute('data-tech', tech.tag || tech.name || '');

    const icon = iconFallback(tech.name);

    const labelEl = document.createElement('span');
    labelEl.className = 'badge__label';
    labelEl.textContent = tech.name || '';

    li.append(icon, labelEl);
    frag.appendChild(li);
  });
  grid.appendChild(frag);
}

/** Experience -> <li class="timeline__item">. */
export function renderTimeline(lang = getLang()) {
  const list = document.getElementById('timeline');
  if (!list || !cvData?.experience) return;
  clear(list);

  const frag = document.createDocumentFragment();
  cvData.experience.forEach((job) => {
    const li = document.createElement('li');
    li.className = 'timeline__item reveal';

    const dot = document.createElement('span');
    dot.className = 'timeline__dot';
    dot.setAttribute('aria-hidden', 'true');

    const role = document.createElement('h3');
    role.className = 'timeline__role';
    role.textContent = localize(job.role, lang);

    const company = document.createElement('p');
    company.className = 'timeline__company';
    company.textContent = job.company || '';

    const period = document.createElement('p');
    period.className = 'timeline__period';
    period.textContent = localize(job.period, lang);

    const desc = document.createElement('p');
    desc.className = 'timeline__desc';
    desc.textContent = localize(job.desc, lang);

    li.append(dot, role, company, period, desc);
    frag.appendChild(li);
  });
  list.appendChild(frag);
}

/** Project filter chips: union of all tags, preserving the existing "all" chip. */
export function renderFilters(lang = getLang()) {
  const container = document.getElementById('project-filters');
  if (!container || !cvData?.projects) return;

  // Preserve the static "all" chip (it carries its own data-i18n).
  const allChip = container.querySelector('[data-filter="all"]');
  clear(container);
  if (allChip) container.appendChild(allChip);

  // Union of tags in first-seen order.
  const seen = new Set();
  const tags = [];
  cvData.projects.forEach((p) => {
    (p.tags || []).forEach((t) => {
      if (!seen.has(t)) {
        seen.add(t);
        tags.push(t);
      }
    });
  });

  const frag = document.createDocumentFragment();
  tags.forEach((tag) => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.type = 'button';
    btn.setAttribute('data-filter', tag);
    btn.textContent = tag;
    frag.appendChild(btn);
  });
  container.appendChild(frag);

  // Reflect current active filter on the (re)built chips.
  syncActiveChip();
}

/** Projects -> .project-card[data-tags="a,b,c"]. */
export function renderProjects(lang = getLang()) {
  const grid = document.getElementById('projects-grid');
  if (!grid || !cvData?.projects) return;
  clear(grid);

  const frag = document.createDocumentFragment();
  cvData.projects.forEach((project) => {
    const tags = project.tags || [];

    const card = document.createElement('article');
    card.className = 'project-card reveal';
    card.setAttribute('data-tags', tags.join(','));

    // Media (decorative placeholder area).
    const media = document.createElement('div');
    media.className = 'project-card__media';
    media.setAttribute('aria-hidden', 'true');

    const body = document.createElement('div');
    body.className = 'project-card__body';

    const title = document.createElement('h3');
    title.className = 'project-card__title';
    title.textContent = project.name || '';

    const desc = document.createElement('p');
    desc.className = 'project-card__desc';
    desc.textContent = localize(project.desc, lang);

    const tagList = document.createElement('ul');
    tagList.className = 'project-card__tags';
    tags.forEach((t) => {
      const tagItem = document.createElement('li');
      tagItem.className = 'project-card__tag';
      tagItem.textContent = t;
      tagList.appendChild(tagItem);
    });

    body.append(title, desc, tagList);

    // Links (optional).
    const links = project.links || {};
    const linkKeys = Object.keys(links).filter((k) => links[k]);
    if (linkKeys.length) {
      const linksWrap = document.createElement('div');
      linksWrap.className = 'project-card__links';
      linkKeys.forEach((key) => {
        const a = document.createElement('a');
        a.className = 'project-card__link';
        a.href = links[key];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = key === 'appstore' ? 'App Store' : key === 'github' ? 'GitHub' : key;
        linksWrap.appendChild(a);
      });
      body.appendChild(linksWrap);
    }

    card.append(media, body);
    frag.appendChild(card);
  });
  grid.appendChild(frag);

  // Apply current filter to the freshly-rendered cards.
  applyFilter(activeFilter);
}

/** Build a single skill pill (optionally led by a brand glyph). */
function buildSkillPill(item) {
  const name = typeof item === 'string' ? item : item?.name || '';
  const iconSlug = typeof item === 'object' ? item?.icon : null;

  const li = document.createElement('li');
  li.className = 'skill-pill';

  const svg = iconSlug ? buildTechIcon(iconSlug) : null;
  if (svg) {
    const iconWrap = document.createElement('span');
    iconWrap.className = 'skill-pill__icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.appendChild(svg);
    li.appendChild(iconWrap);
    li.classList.add('skill-pill--iconed');
  }

  const label = document.createElement('span');
  label.className = 'skill-pill__label';
  label.textContent = name;
  li.appendChild(label);

  return li;
}

/** One "know"/"use" block: header + labelled rows of pills. */
function buildGroupedBlock(block, lang) {
  const groups = document.createElement('div');
  groups.className = 'skill-block__groups';

  (block.groups || []).forEach((group) => {
    const row = document.createElement('div');
    row.className = 'skill-row';

    const label = document.createElement('p');
    label.className = 'skill-row__label';
    label.textContent = localize(group.label, lang);

    const list = document.createElement('ul');
    list.className = 'skill-row__list';
    (group.items || []).forEach((item) => list.appendChild(buildSkillPill(item)));

    row.append(label, list);
    groups.appendChild(row);
  });

  return groups;
}

/** The "can" block: header + a list of memorable outcome lines. */
function buildOutcomeBlock(block, lang) {
  const list = document.createElement('ul');
  list.className = 'skill-outcomes';

  (block.outcomes || []).forEach((outcome) => {
    const li = document.createElement('li');
    li.className = 'skill-outcome';

    const emoji = document.createElement('span');
    emoji.className = 'skill-outcome__emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = outcome.emoji || '›';

    const text = document.createElement('span');
    text.className = 'skill-outcome__text';
    text.textContent = localize(outcome.text, lang);

    li.append(emoji, text);
    list.appendChild(li);
  });

  return list;
}

/** Skills -> three framed blocks (What I know / use / can). */
export function renderSkills(lang = getLang()) {
  const grid = document.getElementById('skills-grid');
  const blocks = cvData?.skills?.blocks;
  if (!grid || !Array.isArray(blocks)) return;
  clear(grid);

  const frag = document.createDocumentFragment();
  blocks.forEach((block) => {
    const card = document.createElement('section');
    card.className = 'skill-block reveal';
    if (block.id) card.setAttribute('data-block', block.id);

    const head = document.createElement('header');
    head.className = 'skill-block__head';

    const emoji = document.createElement('span');
    emoji.className = 'skill-block__emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = block.emoji || '';

    const heading = document.createElement('div');
    heading.className = 'skill-block__heading';

    const title = document.createElement('h3');
    title.className = 'skill-block__title';
    title.textContent = localize(block.title, lang);

    const tagline = document.createElement('p');
    tagline.className = 'skill-block__tagline';
    tagline.textContent = localize(block.tagline, lang);

    heading.append(title, tagline);
    head.append(emoji, heading);

    const body = block.outcomes
      ? buildOutcomeBlock(block, lang)
      : buildGroupedBlock(block, lang);

    card.append(head, body);
    frag.appendChild(card);
  });
  grid.appendChild(frag);
}

/** Socials -> <li><a class="social">. */
export function renderSocials(lang = getLang()) {
  const list = document.getElementById('socials');
  if (!list || !cvData?.socials) return;
  clear(list);

  const frag = document.createDocumentFragment();
  cvData.socials.forEach((social) => {
    const li = document.createElement('li');

    const url = social.url || '#';
    const isWeb = /^https?:/i.test(url);

    const a = document.createElement('a');
    a.className = 'social';
    a.href = url;
    // mailto: / tel: must not open a blank tab
    if (isWeb) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.setAttribute('aria-label', social.label || 'Contact');

    // Tinted icon (SVG) with a first-letter fallback for unknown slugs.
    const icon = document.createElement('span');
    icon.className = 'social__icon';
    icon.setAttribute('aria-hidden', 'true');
    const svg = buildSocialIcon(social.icon);
    if (svg) {
      icon.appendChild(svg);
    } else {
      icon.textContent = (social.label || '?').trim().charAt(0).toUpperCase();
    }

    // Accessible name kept for screen readers, hidden visually (icon-only UI).
    const label = document.createElement('span');
    label.className = 'social__label visually-hidden';
    label.textContent = social.label || '';

    a.append(icon, label);
    li.appendChild(a);
    frag.appendChild(li);
  });
  list.appendChild(frag);
}

/* --------------------------- project filtering -------------------------- */

/** Reflect the active filter visually on the chips. */
function syncActiveChip() {
  document.querySelectorAll('#project-filters .chip').forEach((chip) => {
    const isActive = chip.getAttribute('data-filter') === activeFilter;
    chip.classList.toggle('chip--active', isActive);
    chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

/** Show/hide cards based on a filter tag ('all' shows everything). */
function applyFilter(tag) {
  activeFilter = tag || 'all';
  document.querySelectorAll('#projects-grid .project-card').forEach((card) => {
    const cardTags = (card.getAttribute('data-tags') || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const visible = activeFilter === 'all' || cardTags.includes(activeFilter);
    card.hidden = !visible;
  });
  syncActiveChip();
}

/** Wire chip clicks (event delegation on the filter container). */
export function initFilters() {
  const container = document.getElementById('project-filters');
  if (!container) return;

  container.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip || !container.contains(chip)) return;
    applyFilter(chip.getAttribute('data-filter') || 'all');
  });
}

/* ------------------------------ orchestration --------------------------- */

/** (Re)render every data-driven list for the given language. */
export function renderAll(lang = getLang()) {
  renderStack(lang);
  renderTimeline(lang);
  renderFilters(lang);
  renderProjects(lang);
  renderSkills(lang);
  renderSocials(lang);
}
