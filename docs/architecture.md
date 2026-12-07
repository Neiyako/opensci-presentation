# Architecture

OpenSci Presentation is an MPA: a landing page, three benchmark deck entries, a responsive report entry and any additional example entries wired in `vite.config.ts`, all built by Vite from a shared engine and design system. There is no backend and no runtime API.

## Directory map

```
opensci/
├─ SKILL.md                  main Agent Skill (routing + hard rules)
├─ skills/                   21 sub-skills, one SKILL.md each
├─ references/               on-demand knowledge: styles, layouts, palettes, QA rubric, visual-engine contract…
├─ design-system/            tokens, fonts, type, color themes, materials, grids, backgrounds, cards
├─ engine/src/               deck runtime, transitions, charts, 3D, presenter
├─ components/               reusable chart/component code + CSS
├─ layouts/                  shared layout primitives
├─ examples/
│  ├─ scientific/            benchmark A — research talk
│  ├─ robotics/              benchmark B — engineering defense
│  ├─ product/               benchmark C — product narrative
│  ├─ editorial/             responsive editorial report (report mode)
│  └─ …                      other entries wired in vite.config.ts
├─ assets/previews/          WebP stills of real builds (landing page)
├─ scripts/                  QA capture, interaction test, project checks, asset/visual audits, installer
├─ tests/                    Playwright smoke suite
├─ docs/                     install, usage, skills index, architecture, QA, credits
└─ qa/                       evidence output (deck screenshots/reports, visual audits)
```

## Runtime

`mountDeck(options)` creates a `Deck`:

- The deck is a fixed **1600×900** stage. CSS scales it with one transform (`--deck-scale`) and letterboxes the rest of the window; the HUD lives outside the canvas.
- Every slide is a `SlideMeta` with an id, title, optional chapter/notes/transition and a `factory`.
- The factory receives a context (`root`, `deck`, `signal`, `reducedMotion`, `quality`) and may return `enter / leave / resize / dispose`.
- Slide layers are two stacked containers. A transition writes WAAPI animations on the outgoing and incoming layers, then swaps which one is current.
- `[data-reveal]` elements are choreographed by `motion.ts`; reduced-motion users get the final state immediately.
- Long-lived listeners use the slide's `AbortController` signal; chart instances, Three.js renderers, RAF loops and observers are released on leave/dispose.

### Navigation

| Action | Keys |
| --- | --- |
| Next / previous | → ↓ PageDown Space N / ← ↑ PageUp B |
| First / last | Home / End |
| Overview | G or O |
| Notes | S |
| Presenter window | P |
| Fullscreen | F |
| Timer | T |
| Shortcut help | ? |

Hash routing (`#/slide-id`) and session storage restore the current slide after reload. Wheel gestures are debounced and touch uses a horizontal threshold.

### Presenter

`presenter.html` opens a second window. Both windows join a `BroadcastChannel` named `opensci:<deck-id>`; the deck broadcasts slide state and timer, the presenter sends commands. If `BroadcastChannel` is unavailable the audience deck keeps working and the presenter degrades to a local control surface.

### Print / PDF

`?print=1` renders every slide into a vertical `.deck-print` stack at 16:9, hides the HUD, and exposes a print bar with `window.print()`. The resulting PDF is the browser's print output — honest raster/vector mix, not a bespoke PDF generator.

## Data flow in the examples

```
data.ts  →  slides/*.ts  →  deck.ts  →  main.ts  →  mountDeck
```

- `data.ts` holds synthetic/demo content and says so in the file header.
- Each slide file owns its markup, SVG, chart and interaction; the deck file only orders them.
- `deck.css` per example defines the art direction; shared tokens live in `design-system/`.
- Charts use ECharts core imports; 3D uses Three.js with `CSS2DRenderer` labels.

## Why a fixed canvas

Research and engineering decks are judged on precise alignment, chart legibility and predictable output. A responsive reflow would change the composition at every screen size and break the QA baseline. The deck scales as a whole, so the 1600×900 design is the only design that must be verified. The landing page is a normal responsive website and is tested separately.

## Report mode

`report` shares the design system and quality gates but not the canvas. The mode is declared on the root element:

```html
<html
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="11">
```

- Composition is normal CSS flow — Grid/Flexbox sections, no transform scale. Desktop and mobile are both first-class; a report cannot declare a mobile exception.
- `data-bg-systems` names the 2–3 background systems; each top-level section declares `data-bg-system`. `data-type-systems` names the 3–5 font-color systems; content blocks declare `data-type-system`. `data-font-count` is the number of font families actually rendered (5–15); the browser audit recomputes it.
- Cards declare `data-card`, `data-card-kind`, `data-shape` and `data-grid`. The audit rejects duplicate width×height pairs and requires at least two grid structures, three shape variants and one span/overlap.
- Images and CSS background images carry `data-asset-id`. A manifest at `<work>/assets.manifest.json` (decks: `assets/manifest.json`) records each item's source, license, sha256 hash, score and one unique usage. `scripts/check-assets.mjs` validates the file; `scripts/audit-visual.mjs` checks the rendered page against it.
- The audit writes `qa/visual/<work>/audit.json` plus desktop and mobile screenshots. The editorial report is audited at 1440×1000 and 390×844.

`examples/editorial/` is the reference implementation and `references/visual-engine/README.md` is the contract.

## Offline

- `base: './'` in Vite.
- Fonts are bundled from `@fontsource` (no CDN).
- All examples use local assets.
- `dist/` can be served by any static server or opened through `npm run serve`.

## Quality gates

- `tsc --noEmit`
- `scripts/check-project.mjs` — skill frontmatter, file set, catalogue counts, placeholder/remote-asset scan, synthetic-data labels
- Playwright smoke suite — deck navigation, overview, notes, hash, landing, editorial report
- `scripts/qa.mjs` — per-slide screenshots, overflow/occlusion diagnostics, console/network monitoring, interaction assertions, PASS/FAIL verdict
- `scripts/check-assets.mjs` — asset manifest schema, vendored files, sha256, score/license policy, per-work uniqueness, `data-asset-id` references
- `scripts/audit-visual.mjs` — browser audit: background/type systems, card variance, asset usage and hashes, responsive overflow, console/network, PASS/FAIL verdict

## Deliberate constraints

- No client-side framework: the deck runtime is small, direct DOM code.
- No server rendering: the artifact is static and portable.
- No CMS: content lives in typed TypeScript so it can be reviewed and diffed.
- No hidden data: every synthetic number is labelled in the deck and in `data.ts`.
