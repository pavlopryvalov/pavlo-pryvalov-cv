# Pavlo Pryvalov — CV / Portfolio

A bilingual (EN/UA) single-page portfolio for **Pavlo Pryvalov, Senior iOS Engineer** — fast, accessible, and built with zero dependencies and no build step.

## Features

- **Bilingual i18n** — full English / Ukrainian content, switchable at runtime (persisted in `localStorage`, respects browser language on first visit).
- **Dark / light theme** — defaults to dark, respects `prefers-color-scheme`, applied before first paint to avoid FOUC (persisted in `localStorage`).
- **Document-matched design** — typography and colors taken from the source CV: **Jura** for body text, **Alice** for headings, a **blue** primary accent (`#0076ba` / `#0082cc`) and a **warm orange** secondary accent used for section numbers, the `//` skill markers, and hero glow.
- **Responsive** — mobile-first layout that scales cleanly to desktop.
- **Sections** — hero (with a photo slot), about, tech stack, experience timeline, filterable projects, skills, and contact with tinted icon buttons.
- **Animations** — scroll-reveal via `IntersectionObserver`, optionally enhanced by GSAP; gracefully degrades and honors `prefers-reduced-motion`.
- **Accessible** — semantic landmarks, skip link, ARIA states on interactive controls, keyboard-friendly, WCAG-AA contrast in both themes.
- **SEO / Open Graph** — meta description, Open Graph and Twitter Card tags, SVG favicon.
- **No build step** — pure static files served straight from the repo root.

## Tech

- Vanilla **HTML**, **CSS**, and **JavaScript** (ES modules).
- **Jura** + **Alice** web fonts and optional **GSAP** + **ScrollTrigger**, all loaded via CDN (the site works without GSAP).
- No bundler, no framework, no package install required to run.

## Project structure

```
.
├── index.html        # Single page; all sections live here
├── styles/           # Split CSS: base, theme, layout, components, sections, animations, responsive
├── scripts/          # ES modules: boot, main, i18n, theme, render, animations
├── i18n/             # en.json, uk.json — all static UI strings
├── data/             # cv.json — bilingual CV content (stack, experience, projects, skills, socials)
├── assets/           # photo.svg (photo slot), og-image.svg, cv-placeholder.pdf, icons/favicon.svg
├── docs/             # CONTRACT.md — shared HTML/CSS/JS/content interface
├── netlify.toml      # Netlify deploy + headers config
└── README.md
```

## Run locally

This is a static site, but the JavaScript uses **ES modules** and **`fetch()`** (to load `i18n/*.json` and `data/cv.json`). Browsers block both of those over the `file://` protocol, so opening `index.html` directly **will break content loading**. Serve it over HTTP instead.

Pick any one of these from the project root:

```bash
# Option 1 — Python (no install needed on most systems)
python3 -m http.server 8000

# Option 2 — Node
npx serve

# Option 3 — VS Code: install the "Live Server" extension, then
#            right-click index.html → "Open with Live Server"
```

Then open **http://localhost:8000** (Option 1) or the URL printed by the tool.

## Editing content

All text and CV data live in JSON — **no HTML edits are needed** to update content:

- **UI strings** (nav, headings, buttons, labels): `i18n/en.json` and `i18n/uk.json`. Keep keys identical in both files.
- **CV content** (tech stack, experience, projects, skills, social links): `data/cv.json`. List items use bilingual `{ "en": ..., "uk": ... }` fields and are rendered for the active language.

See `docs/CONTRACT.md` for the exact i18n key list and `cv.json` schema.

### Common edits

- **Add a social/contact link:** add an entry to `socials` in `data/cv.json` — `{ "label", "icon", "url" }`. Supported `icon` slugs: `email`, `phone`, `telegram`, `linkedin`, `github`, `twitter`, `notion` (unknown slugs fall back to the first letter). Web URLs open in a new tab; `mailto:` / `tel:` links do not.
- **Add a project filter tag:** filter chips are generated from the union of `projects[].tags`. Keep project tags within the `stack[].tag` vocabulary so a matching badge exists.

## Placeholders to replace before publishing

- **Photo** — the hero shows `assets/photo.svg` ("YOUR PHOTO"). Drop in a real headshot and update the `src` on `.hero__photo` in `index.html` (e.g. `assets/photo.jpg`).
- **CV PDF** — `assets/cv-placeholder.pdf` backs the "Download CV" button; replace it with the real CV.
- **GitHub link** — not yet added to `socials` in `data/cv.json` (no URL yet).
- **`og:url`** — set it in `index.html` to the live site URL after deploying.

> `assets/og-image.svg` and `assets/icons/favicon.svg` already carry the real name/branding.

## Deploy to Netlify

Primary hosting target. Free, with auto-deploy on every push.

### 1. Initialize and commit

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
```

### 2. Push to GitHub

Using the GitHub CLI (creates the repo and pushes in one step):

```bash
gh repo create pavlo-pryvalov-cv --public --source=. --remote=origin --push
```

Or manually, if you created the repo on github.com first:

```bash
git remote add origin https://github.com/<your-username>/<repo>.git
git push -u origin main
```

### 3. Connect on Netlify

1. Go to [Netlify](https://app.netlify.com/) → **Add new site** → **Import an existing project**.
2. Connect GitHub and pick your repository.
3. Build settings:
   - **Build command:** _(leave empty)_
   - **Publish directory:** `.`
4. Click **Deploy**.

Every push to `main` redeploys automatically. The included `netlify.toml` already encodes the publish directory, the empty build command, and the cache/security headers — so the defaults above are filled in for you.

### 4. Result

Your site goes live at **https://&lt;name&gt;.netlify.app** (you can rename the subdomain in **Site settings → Domain management**).

## Deploy to Cloudflare Pages (alternative)

1. [Cloudflare Pages](https://pages.cloudflare.com/) → **Create a project** → **Connect to Git** → pick the repo.
2. Build settings:
   - **Framework preset:** `None`
   - **Build command:** _(leave empty)_
   - **Build output directory:** `/` (repo root)
3. **Save and Deploy** → site goes live at **https://&lt;name&gt;.pages.dev**.
