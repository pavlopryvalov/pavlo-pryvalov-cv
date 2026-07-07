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

/** Skills -> .skill-group blocks. */
export function renderSkills(lang = getLang()) {
  const grid = document.getElementById('skills-grid');
  if (!grid || !cvData?.skills) return;
  clear(grid);

  const frag = document.createDocumentFragment();
  cvData.skills.forEach((group) => {
    const block = document.createElement('div');
    block.className = 'skill-group reveal';

    const title = document.createElement('h3');
    title.className = 'skill-group__title';
    title.textContent = localize(group.title, lang);

    const list = document.createElement('ul');
    list.className = 'skill-group__list';
    (group.items || []).forEach((item) => {
      const li = document.createElement('li');
      li.className = 'skill-group__item';
      li.textContent = item;
      list.appendChild(li);
    });

    block.append(title, list);
    frag.appendChild(block);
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
