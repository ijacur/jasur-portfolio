# Design Spec: Jasur Shukurov Founder Dossier V2.0 (`Option B`)

**Date:** 2026-12-14  
**Author:** Antigravity (on user delegation: Option B — Deep-Tech / Clinical Founder Dossier)  
**Target Directory:** `/Users/jasur/jasur_portfolio`  
**Live Origins:** `https://jasur-shukurov-portfolio.vercel.app` & `https://ijacur.github.io/jasur-portfolio/`

---

## 1. Objective & Paradigm Shift

Replace the October *American Psycho* / Wall Street business-card aesthetic (`ANTIGRAVITY SYSTEMS`, `$2 vs $375` arbitrage headline, Patrick Bateman voice quote, and `EpiVision XR`) with a credible, clinical-precision **Founder & Systems Architect Dossier** built for:
- **Launch Lab 21 StartUp Alley (Dec 21, 2026)** and **Demo Day (Jan 15, 2027)** mentors and investors.
- Private clinic directors and clinical advisors evaluating **MedLoop AI**.
- Engineering peers, game portals, and international collaborators inspecting **Dorboz 3D**, **Samarkand Federated Agentic Web**, and **School 21** systems work.

### Radical Truth Constraints
- **Zero fabricated traction:** MedLoop AI is explicitly framed as a working pre-pilot deterministic triage MVP in the Launch Lab 21 cohort (`0` paying clinics / `0` completed CustDev interviews — never claim clinic revenue or client counts).
- **Zero dead external links:** All external links on the page must resolve with verified `HTTP 200`. Do not link `sammuleader.uz` (currently returning `HTTP 502`); describe SamSMU student initiatives without a broken CTA.
- **2022–2025 Origin:** Industrial sewing machinery repair and trade (`2022–2025`) is represented strictly as a concise 1-line practical hardware/commerce foundation milestone before university and School 21.

---

## 2. Visual System & Typography

- **Aesthetic Polarity:** Default **Clinical Porcelain Light** (`#F6F8FA` ground, `#FFFFFF` elevated panels, `#0F172A` primary ink, `#475569` secondary ink, `#0B7A75` surgical teal accent) with a 1-click **Diagnostic Dark Mode** toggle (`#0A0E14` ground, `#111822` panels, `#F1F5F9` primary ink, `#2DD4BF` cyan-teal accent), persisted in `localStorage` (`jasur_appearance`).
- **Typography (2 font families max, full Latin Extended + Cyrillic support):**
  - Display & Editorial Headings: `'IBM Plex Serif', Georgia, serif`
  - Body, UI & Tabular Numbers: `'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif` (with `font-variant-numeric: tabular-nums`)
  - Code / Telemetry tokens inside UI use clean monospace fallback only where explicitly tabular/ID-tagged, keeping primary reading strictly serif/sans.
- **Typographic Rules:** Curly quotes (`“”`, `‘’`), real em-dashes (`—`) and en-dashes (`–`), letterspaced short uppercase labels (`0.06em`–`0.10em`), `max-width: 65ch` on narrative paragraphs, `line-height` in `1.35`–`1.65`, zero exclamation-mark hype.
- **Signature Component:** An interactive **Founder Dossier Readout** panel alongside the Hero thesis featuring clickable **Track Tabs** (`Venture`, `Engineering`, `Origins`) that smoothly switch live operational focus details without bloat.

---

## 3. Information Architecture & Interactive Contracts

### Header Navigation
- Brand monogram `JS` + `Jasur Shukurov`
- Links: `#dossier` (Dossier), `#timeline` (Journey), `#capabilities` (Focus), `#systems` (Systems), `#contact` (Contact)
- Controls:
  - Language switcher: `UZ` (default) · `EN` · `RU`
  - Theme polarity switcher: `Light` · `Dark`

### Section 1: Hero & Interactive Founder Dossier Readout (`#dossier`)
- Status pill: `LAUNCH LAB 21 COHORT • STARTUP ALLEY DEC 21 • SAMARKAND / TASHKENT`
- Display H1: `JASUR SHUKUROV`
- Role Line: `MedLoop AI Founder • Healthcare Management (SamSMU) • Systems & 3D Engineer (School 21)`
- Summary thesis + CTAs:
  - Primary: `Join @Shukurov_Jasur` (`https://t.me/Shukurov_Jasur`)
  - Secondary: `Download VCard (.vcf)` (`jasur_shukurov.vcf`)
  - Tertiary: `Explore Systems` (`#systems`)
- Right Column Signature Readout (`role="tablist"`):
  - Tab 1 (`Venture`): MedLoop AI (`medloopai.vercel.app`), Launch Lab 21 StartUp Alley (Dec 21) -> Demo Day (Jan 15), VetLoop AI (`12/12` tests).
  - Tab 2 (`Engineering`): School 21 (`machampk`, Irbis Tribe Master), C/C++, PostgreSQL, POSIX Sockets, `Dorboz 3D` (`97 KB` WebGL), WebMCP CORS Federation (`61/61` tests).
  - Tab 3 (`Origins`): SamSMU Management (`2025–2029`), SamMU Leaders initiative, `2022–2025` practical sewing-machinery maintenance & sales foundation.

### Section 2: Transition & Timeline (`#timeline`)
- 4 chronological dossier entries explaining the shift from `2022–2025` real-world mechanical trade -> `Sep 2025` SamSMU Healthcare Management -> `Dec 2025` School 21 (`machampk`, Irbis) -> `Nov–Dec 2026` Launch Lab 21 (`MedLoop AI`, `Dorboz 3D`, `Samarkand Agentic Web`).

### Section 3: Three Core Capabilities (`#capabilities`)
1. **Clinical & MedTech Architecture (`MedLoop AI` / `VetLoop` / SamSMU)** — Deterministic biomarker reference validation, Uzbek plain-language patient UX, 1-tap specialist triage routing.
2. **Systems, 3D Engines & Federated Web (`School 21` / `Dorboz 3D` / `WebMCP`)** — Low-level C/C++, PostgreSQL, Python/FastAPI, sub-100 KB 3D game engine design, multi-origin CORS tool federation.
3. **B2B Telegram Automation & AI Media (`aiogram 3` / `Google Vids`)** — Production Telegram storefronts and booking workflows, plus short-form 9:16 educational & campus storytelling (`@Shukurov_Jasur`).

### Section 4: Shipped Live Systems with Category Filter (`#systems`)
Filter buttons (`All`, `MedTech & AI`, `3D & Agentic`, `Bots & Commerce`) toggling card visibility cleanly with ARIA `aria-pressed`:
1. **MedLoop AI** (`medtech`) — `https://medloopai.vercel.app` & `https://turnir-launch-lab.vercel.app`
2. **Dorboz 3D** (`systems`) — `https://dorboz.vercel.app`
3. **Samarkand Federated Agentic Web** (`systems`) — `https://samarkand-boutique.vercel.app`, `https://samarkand-courier.vercel.app`, `https://github.com/ijacur/samarkand-agentic-web`
4. **VetLoop AI** (`medtech`) — Tested Prototype badge (`12/12` automated tests; no broken link)
5. **Telegram Bot Architecture Demo** (`commerce`) — `https://jasur-bots-demo.vercel.app` & `https://clinic-ai-bot-demo.vercel.app`
6. **CABANI SHOES OUTLET & Commerce** (`commerce`) — `https://cabani-shoes-outlet.vercel.app` & `https://marvarid-export.vercel.app`

### Section 5: Channel QR & Verified Contact Coordinates (`#contact`)
- Official Telegram Channel `@Shukurov_Jasur` card with scannable vector QR (`qr_shukurov_jasur.svg` SVG inline)
- Direct Coordinates: `+998 88 223 33 34`, `t.me/jasurceo`, `instagram.com/jasurceo`, `jasurshukurov701@gmail.com`, `github.com/ijacur`, `Samarkand / Tashkent, Uzbekistan`

---

## 4. Edge-Case & Verification Contract

| Requirement / Edge Case | Verification Mechanism |
| :--- | :--- |
| Trilingual parity (`uz`, `en`, `ru`) & static fallback sync | `i18n.json` strictly equal to inline `const i18n` in `index.html`; equal key sets; zero missing keys; default static HTML matches `uz`. |
| Complete removal of legacy Oct/Nov themes | Assertion scan fails if `"American Psycho"`, `"Pierce & Pierce"`, `"Patrick Bateman"`, `"Silian Rail"`, `"EpiVision"`, `"$2 vs $375"`, or `"sammuleader.uz"` appear in `index.html` or `i18n.json`. |
| Interactive Dossier Tabs + System Filter + Theme + Lang | Headless Chrome CDP tests click every language (`uz`, `en`, `ru`), both themes (`light`, `dark`), every hero dossier tab (`venture`, `engineering`, `origins`), and every project filter (`all`, `medtech`, `systems`, `commerce`) and verify active DOM state + zero console errors. |
| Responsive zero-overflow layout | Automated geometry checks at `1280×800` and `360×800` confirm `scrollWidth <= innerWidth`, zero clipped cards, zero overlapping siblings. |
| Zero secrets / placeholders | Regex audit confirms zero leaked API tokens and zero `TODO`/`TBD`/`FIXME`/`lorem ipsum`/`localhost` strings. |
