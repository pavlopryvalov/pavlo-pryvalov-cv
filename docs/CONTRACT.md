# Build Contract — single source of truth for all agents

This file defines the shared interface between HTML, CSS, JS, and content.
**Do not change `index.html` structure, class names, IDs, or data attributes.**
Read `index.html` together with this file before implementing.

---

## 1. Directory structure
```
index.html
styles/   base.css theme.css layout.css components.css sections.css animations.css responsive.css
scripts/  boot.js main.js i18n.js theme.js render.js animations.js (filter logic lives in render.js)
i18n/     en.json uk.json
data/     cv.json
assets/   icons/favicon.svg  og-image.svg  cv-placeholder.pdf
```

## 2. Theme contract
- `<html data-theme="dark">` is the theme attribute. Allowed values: `dark` | `light`.
- Default theme = `dark`. `scripts/boot.js` sets it before paint from localStorage key `cv-theme`, else `prefers-color-scheme`.
- `theme.css` MUST define all colors as CSS custom properties on `:root` and override them under `[data-theme="light"]`.
- Theme toggle button: `#theme-toggle`. Sun icon shown in dark mode (to switch to light), moon icon shown in light mode. CSS controls icon visibility via `[data-theme]`.

## 3. i18n contract
- `<html lang="en">` — allowed: `en` | `uk`. Default `en`.
- `scripts/boot.js` sets `lang` before paint from localStorage key `cv-lang`, else `navigator.language` (uk* -> uk, else en).
- Static text: elements carry `data-i18n="section.key"`; JS sets `element.textContent` to the translated string.
- Aria/attr text: `data-i18n-aria="key"` sets `aria-label`. (Optional `data-i18n-attr` not required.)
- Language buttons: `.lang-switch__btn[data-lang="en|uk"]`. Active one has `aria-pressed="true"`.
- Translation files are FLAT-ish JSON keyed by dotted strings resolved by path. See key list in §5.
- Repeating/list content (stack, experience, projects, skills, socials) is NOT in i18n files — it lives in `data/cv.json` with `{ "en": ..., "uk": ... }` bilingual fields, rendered by JS using the current lang.

## 4. DOM render targets (filled by scripts/render.js from data/cv.json)
| Element ID            | Renders                              |
|-----------------------|--------------------------------------|
| `#stack-grid`         | `<li class="badge" data-tech="..">` items |
| `#timeline`           | `<li class="timeline__item">` items  |
| `#project-filters`    | `.chip[data-filter="<tag>"]` buttons (keep existing "all") |
| `#projects-grid`      | `.project-card[data-tags="a,b,c"]` cards |
| `#skills-grid`        | `.skill-group` blocks                |
| `#socials`            | `<li><a class="social">` links       |

### Required class names (CSS must style these; JS must emit these)
- Buttons: `.btn`, `.btn--primary`, `.btn--ghost`
- Stack badge: `.badge` (interactive hover), inner `.badge__icon`, `.badge__label`
- Timeline: `.timeline`, `.timeline__item`, `.timeline__dot`, `.timeline__role`, `.timeline__company`, `.timeline__period`, `.timeline__desc`
- Project filter chips: `.chip`, active state `.chip--active`
- Project card: `.project-card`, `.project-card__media`, `.project-card__body`, `.project-card__title`, `.project-card__desc`, `.project-card__tags`, `.project-card__tag`, `.project-card__links`, link `.project-card__link`
- Skills (three blocks — "What I know / use / can"): block `.skill-block` (`data-block="know|use|can"`), header `.skill-block__head`, `.skill-block__emoji`, `.skill-block__title`, `.skill-block__tagline`; grouped body `.skill-block__groups` → `.skill-row`, `.skill-row__label`, `.skill-row__list`, pill `.skill-pill` (icon-led `.skill-pill--iconed`, inner `.skill-pill__icon`, `.skill-pill__label`); outcome body `.skill-outcomes` → `.skill-outcome`, `.skill-outcome__emoji`, `.skill-outcome__text`
- Socials: `.social`
- Reveal animation hook: `.reveal` (initial hidden) -> `.reveal.is-visible` (animated in). IntersectionObserver adds `is-visible`.

## 5. i18n key list (must exist in BOTH en.json and uk.json)
```
meta.title, meta.description
a11y.skip, a11y.theme
brand.name
nav.about, nav.stack, nav.experience, nav.projects, nav.skills, nav.contact
hero.eyebrow, hero.name, hero.role, hero.tagline, hero.cta_contact, hero.cta_cv
about.title, about.p1, about.p2
about.fact1_label, about.fact1_value, about.fact2_label, about.fact2_value, about.fact3_label, about.fact3_value
stack.title, stack.subtitle
experience.title
projects.title, projects.filter_all
skills.title
contact.title, contact.subtitle, contact.cta
footer.rights
```

## 6. data/cv.json schema
```json
{
  "stack": [
    { "name": "Swift", "icon": "swift", "tag": "Swift" }
  ],
  "experience": [
    {
      "company": "Acme Mobile",
      "period": { "en": "2022 — Present", "uk": "2022 — дотепер" },
      "role": { "en": "Senior iOS Developer", "uk": "Senior iOS-розробник" },
      "desc": { "en": "...", "uk": "..." }
    }
  ],
  "projects": [
    {
      "name": "FocusFlow",
      "tags": ["Swift", "SwiftUI", "Core Data"],
      "desc": { "en": "...", "uk": "..." },
      "links": { "appstore": "https://...", "github": "https://..." }
    }
  ],
  "skills": [
    {
      "title": { "en": "Languages", "uk": "Мови" },
      "items": ["Swift", "Objective-C", "Python"]
    }
  ],
  "socials": [
    { "label": "GitHub", "icon": "github", "url": "https://github.com/yourname" }
  ]
}
```
- `stack[].icon` and `socials[].icon` are slugs; render.js may use inline SVG sprite or first-letter fallback. Keep simple.
- Project filter is driven by `projects[].tags`; filter chips are the union of all tags. Card matches a filter when its tags include the active tag (or filter === "all").

## 7. Animation / performance rules
- Animate only `transform` and `opacity`. No animating width/height/top/left/color for reveals.
- Respect `prefers-reduced-motion: reduce` — disable transforms/transition durations, show content immediately. Both CSS and JS must honor it (JS: skip GSAP, just add `is-visible`).
- Images: `loading="lazy"` and explicit width/height where applicable.
- GSAP is optional/progressive: `scripts/animations.js` must work (basic IntersectionObserver reveals + smooth scroll) even if `window.gsap` is undefined.

## 8. JS module responsibilities
- `boot.js` — classic (non-module) script in <head>: set `data-theme` and `lang` ASAP. No imports.
- `main.js` — ES module entry. Imports and initializes i18n, theme, render, animations in correct order: load cv.json + active translations -> apply i18n -> render lists -> init theme toggle -> init animations -> init project filter. Re-apply i18n & re-render on language change.
- `i18n.js` — fetch `i18n/<lang>.json`, `applyTranslations(dict)`, `setLanguage(lang)` (updates localStorage `cv-lang`, `<html lang>`, button aria-pressed, dispatches a `languagechange`-style callback so lists re-render).
- `theme.js` — `initTheme()` wires `#theme-toggle`, toggles `data-theme`, persists `cv-theme`.
- `render.js` — fetch `data/cv.json` once, expose render functions for stack/timeline/projects/filters/skills/socials using current lang; provides `setLang` re-render. Owns project filter logic.
- `animations.js` — IntersectionObserver for `.reveal`, smooth-scroll for in-page anchors, optional GSAP enhancements, mobile nav toggle (`#nav-toggle`/`#nav-menu`), header shadow on scroll.

Keep everything dependency-free except optional GSAP. No build step. Use relative paths.
