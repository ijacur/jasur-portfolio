# Founder Dossier V2.0 Implementation Plan

> **For agentic workers:** Execute tasks sequentially with test-first verification (`npm test` -> RED -> GREEN -> Chrome visual verification -> deploy).

**Goal:** Rebuild `/Users/jasur/jasur_portfolio` into Option B (Clinical & Deep-Tech Founder Dossier) with synchronized UZ/EN/RU translations, Light/Dark clinical polarity, interactive Hero Dossier tabs, filterable 6-system portfolio grid, updated VCard, and passing headless Chrome CDP verification.

**Architecture:** Single-dependency-free static production site (`index.html` + `i18n.json` + `jasur_shukurov.vcf` + `qr_shukurov_jasur.svg`) verified by a pure Node + Chrome CDP suite (`tests/verify_portfolio.mjs`) and excluded test/docs artifacts via `.vercelignore`.

**Tech Stack:** HTML5, Vanilla CSS (Design Tokens, Light/Dark Themes, Fluid Responsive Grid), Vanilla ES Modules JS, Node.js `node:assert/strict`, Headless Chrome DevTools Protocol.

## Global Constraints
- Pure static cloud operation (zero backend required; operates on Vercel & GitHub Pages).
- Two font families maximum: `IBM Plex Serif` and `IBM Plex Sans`.
- Uzbek (`uz`) is the default language on first visit, switchable live to `en` and `ru` with `localStorage` persistence (`jasur_lang`).
- No fabricated metrics (`0` paying clients/CustDev baseline respected); zero *American Psycho* / arbitrage / `EpiVision XR` / broken `sammuleader.uz` references.
- Exact visual and link parity across all 3 languages and both `1280×800` desktop and `360×800` mobile viewports.

---

### Task 1: Exclude docs/screenshots from Vercel & Write Failing Tests (RED)

**Files:**
- Modify: `/Users/jasur/jasur_portfolio/.vercelignore`
- Modify: `/Users/jasur/jasur_portfolio/tests/verify_portfolio.mjs`

- [ ] **Step 1: Update `.vercelignore`** so `docs/` and preview PNGs are not unnecessarily uploaded to production while keeping `index.html`, `i18n.json`, `jasur_shukurov.vcf`, and `qr_shukurov_jasur.svg`.
- [ ] **Step 2: Rewrite `tests/verify_portfolio.mjs` (RED)** to assert:
  - Inline `const i18n` in `index.html` strictly equals `i18n.json` across `uz`, `en`, `ru` with zero missing/extra keys.
  - Forbidden legacy terms (`American Psycho`, `Pierce & Pierce`, `Patrick Bateman`, `Silian Rail`, `EpiVision`, `$2 vs $375`, `sammuleader.uz`) are absent from `index.html`, `i18n.json`, and `jasur_shukurov.vcf`.
  - Updated `jasur_shukurov.vcf` contains `MedLoop AI`, `+998882233334`, `jasurshukurov701@gmail.com`, `t.me/Shukurov_Jasur`, `t.me/jasurceo`, `github.com/ijacur`.
  - All expected shipped system cards (`medloop`, `dorboz`, `agentic`, `vetloop`, `bots`, `commerce`) and verified URLs (`medloopai.vercel.app`, `dorboz.vercel.app`, `samarkand-boutique.vercel.app`, `samarkand-courier.vercel.app`, `github.com/ijacur/samarkand-agentic-web`, `jasur-bots-demo.vercel.app`, `cabani-shoes-outlet.vercel.app`) are present.
  - Headless Chrome CDP validates language switching (`uz`, `en`, `ru`), appearance toggling (`light`, `dark`), Hero Dossier tab switching (`venture`, `engineering`, `origins`), Systems category filtering (`all`, `medtech`, `systems`, `commerce`), zero console/page errors, and zero horizontal overflow/overlap across `1280×800` and `360×800`.
- [ ] **Step 3: Run `npm test`** and confirm it FAILS against the old codebase.

---

### Task 2: Update Digital VCard, `package.json`, and Trilingual SSOT (`i18n.json`)

**Files:**
- Modify: `/Users/jasur/jasur_portfolio/jasur_shukurov.vcf`
- Modify: `/Users/jasur/jasur_portfolio/package.json`
- Modify: `/Users/jasur/jasur_portfolio/i18n.json`

- [ ] **Step 1:** Update `jasur_shukurov.vcf` with current role (`Founder of MedLoop AI | Systems & 3D Engineer`), email (`jasurshukurov701@gmail.com`), GitHub (`https://github.com/ijacur`), Telegram channel (`https://t.me/Shukurov_Jasur`), personal Telegram (`https://t.me/jasurceo`), Instagram (`https://instagram.com/jasurceo`), and phone (`+998882233334`).
- [ ] **Step 2:** Update `package.json` metadata (`name`, `description`, `keywords`) cleanly.
- [ ] **Step 3:** Author complete, natural, typographically proper `uz`, `en`, and `ru` translation dictionaries in `i18n.json` with identical key schemas.

---

### Task 3: Rebuild `index.html` with Clinical & Deep-Tech Founder Dossier UI (GREEN)

**Files:**
- Modify: `/Users/jasur/jasur_portfolio/index.html`

- [ ] **Step 1:** Build clean semantic HTML5 + CSS design tokens for `light` (Clinical Porcelain) and `dark` (Diagnostic Obsidian) modes using `IBM Plex Serif` + `IBM Plex Sans`, crisp `1px` structural borders, responsive mobile nav drawer/row, Hero Dossier interactive readout, Founder Journey timeline, 3 Capabilities grid, filterable 6-System portfolio matrix, `@Shukurov_Jasur` QR showcase, and verified contact block.
- [ ] **Step 2:** Sync inline `const i18n` strictly with `i18n.json`, set default `<html lang="uz">`, and wire accessible JS handlers (`switchLang`, `switchAppearance`, `selectDossierTab`, `filterSystems`) with `localStorage` persistence.

---

### Task 4: Verification, Visual Inspection, Secret Audit & Live Cloud Deploy

**Files:**
- Run verification across `/Users/jasur/jasur_portfolio`

- [ ] **Step 1:** Run `npm test` (`node tests/verify_portfolio.mjs`) and confirm exit code `0`.
- [ ] **Step 2:** Capture headless Chrome screenshots of Light mode (`1280×900` top/lower + `360×800`) and Dark mode (`1280×900`) and inspect rendered PNGs visually via `read_file`.
- [ ] **Step 3:** Run `git diff --check` and secret regex scan (`AIza...`, `sk-ant-...`, bot tokens).
- [ ] **Step 4:** Commit cleanly on `master`, push to `github.com/ijacur/jasur-portfolio`, deploy to Vercel production (`vercel deploy --prod --yes`), and confirm live `HTTP 200` on `https://jasur-shukurov-portfolio.vercel.app`.
