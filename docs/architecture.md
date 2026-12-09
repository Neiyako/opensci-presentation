# Architecture

OpenSci Presentation is an MPA: a landing page, three benchmark deck entries, two additional deck entries, a responsive report entry and any further entries wired in `vite.config.ts`, all built by Vite from a shared engine and design system. There is no backend and no runtime API.

## Directory map

```
opensci/
├─ SKILL.md                  main Agent Skill (routing + hard rules)
├─ skills/                   22 sub-skills, one SKILL.md each
├─ references/               on-demand knowledge: styles, layouts, palettes, QA rubric, visual-engine and presentation-engine contracts…
├─ design-system/            tokens, fonts, type, color themes, materials, grids, backgrounds, cards
├─ engine/src/               deck runtime, steps, transitions, presenter, scenes, interactions, charts, 3D
├─ components/               reusable chart/component code + CSS
├─ layouts/                  shared layout primitives
├─ examples/
│  ├─ scientific/            benchmark A — research talk
│  ├─ robotics/              benchmark B — engineering defense
│  ├─ journal/               benchmark C — system demo (fragments, presenter, scenes)
│  ├─ signals/               additional deck — six visual languages
│  ├─ product/               additional deck — product narrative
│  ├─ editorial/             responsive editorial report (report mode)
│  └─ …                      further entries wired in vite.config.ts
├─ assets/previews/          WebP stills of real builds (landing page)
├─ scripts/                  QA capture, interaction test, project checks, asset/visual audits, installer
├─ tests/                    Playwright smoke suite
├─ docs/                     install, usage, skills index, architecture, QA, credits
└─ qa/                       evidence output (deck screenshots/reports, visual audits, perf/deck audits)
```

## Module map

The runtime is thirteen modules. A work may use fewer; it may not skip the gates owned by the ones it uses. `references/presentation-engine/README.md` is the V3 contract.

| # | Module | Source | Owns |
|---|---|---|---|
| 1 | Presentation Engine | `engine/src/deck.ts` | stage, layers, transitions, navigation, overview, notes, black screen, fullscreen, print, timer |
| 2 | Animation Orchestration | `engine/src/steps.ts`, `engine/src/motion.ts` | `[data-step]` fragments, `[data-reveal]` entrance, step queue, skip |
| 3 | Presenter Link | `engine/src/presenter.ts` | second-window state, notes, clock, step, black screen, commands |
| 4 | Interaction Components | `engine/src/interact.ts` | tabs, disclosure, reveal, range, compare, hotspots, lightbox, stepper, timeline |
| 5 | Three.js Scene Library | `engine/src/scenes.ts` | particle field, shader background, wire object, data sculpture, dot sphere, network |
| 6 | Stage / WebGL | `engine/src/three.ts` | renderer, resize, RAF, disposal, quality |
| 7 | Chart Visualization | `engine/src/charts.ts` | ECharts core registration and token bridge |
| 8 | Background Generator | `design-system/backgrounds/backgrounds.css` | paper/cyan/ink systems, mesh, aurora, noise, liquid |
| 9 | Container Shape Library | `design-system/cards/cards.css` | square, cut, arch, circle, ticket, organic, hex, layered, type panel, image, borderless |
| 10 | Layout Composition | `layouts/layouts.css`, `design-system/grids/grid.css` | editorial, split, free, diagonal, radial, overlap, masonry, bento |
| 11 | Typography System | `design-system/typography/` | families, roles, scales |
| 12 | Screenshot Critic | `scripts/qa.mjs`, `scripts/audit-visual.mjs`, `scripts/shots.mjs` | per-slide screenshots, overflow/occlusion, composition variance, verdict |
| 13 | Performance Auditor | `scripts/perf-audit.mjs` (contract) | load, navigation latency, FPS, heap growth, WebGL fallback |

## Runtime

`mountDeck(options)` creates a `Deck`:

- The deck is a fixed **1600×900** stage. CSS scales it with one transform (`--deck-scale`) and letterboxes the rest of the window; the HUD lives outside the canvas.
- Every slide is a `SlideMeta` with an id, title, optional chapter/notes/transition/`steps` and a `factory`.
- The factory receives a context (`root`, `deck`, `signal`, `reducedMotion`, `quality`) and may return `enter / leave / resize / step / dispose`.
- Slide layers are two stacked containers. A transition writes WAAPI animations on the outgoing and incoming layers, then swaps which one is current.
- `[data-reveal]` elements are choreographed by `motion.ts`; reduced-motion users get the final state immediately.
- Long-lived listeners use the slide's `AbortController` signal; chart instances, Three.js renderers, RAF loops and observers are released on leave/dispose.

### Step lifecycle

```text
factory(ctx) → lifecycle
prepareReveal(root)                  // [data-reveal]:not([data-step])
prepareSteps(root, def.steps ?? 0)   // step 1 stays visible (autoStep), later steps hidden
layer visible → enter()
runReveal()                          // entrance only
advance() → revealStep(n) → lifecycle.step(n, 'forward')
retreat() → hideStep(n) → lifecycle.step(n - 1, 'back')
finishSteps() → revealAllSteps() → lifecycle.step(total, 'forward')
jumpStep(n) → repeated reveal/hide through the step queue
leave() → dispose() → abort signal → layer removed
```

- Step 1 is visible on slide entry by default (`autoStep`); later steps are hidden with `is-step-pending` + `inert` + `aria-hidden`, and layout is preserved. Set `autoStep: false` when the first fragment must be a surprise. Under reduced motion steps are activated without animation but `lifecycle.step` still fires.
- `nextStep`/`prevStep` and `jumpStep` serialize on `stepQueue`; `advance`/`retreat` check the transition lock and step before changing slide.
- Empty step numbers are skipped so a gap cannot stall the queue. `Shift + →` finishes all fragments and changes slide; `Shift + ←` changes slide without replaying them.
- Changing a slide resets the count to 0 and recomputes the total. `SlideMeta.steps` reserves lifecycle-only steps; the HUD shows dots for totals ≤ 10.

Full detail: `references/presentation-engine/fragments.md`.

### Navigation

| Action | Keys |
| --- | --- |
| Next fragment / slide | → ↓ PageDown Space Enter |
| Previous fragment / slide | ← ↑ PageUp Backspace |
| Skip fragments, change slide | Shift + → / Shift + ← |
| First / last | Home / End |
| Overview | G or O |
| Notes | N or S |
| Presenter window | P |
| Fullscreen | F |
| Toggle HUD while presenting | H |
| Black screen | B |
| Timer | T |
| Shortcut help | ? |
| Exit black / close overlay | Esc |

Hash routing (`#slide-id` or `#/slide-id`) and session storage restore the current slide after reload; `DeckOptions.start` sets a first-run entry. Wheel gestures are debounced and touch uses swipe thresholds. Click-to-advance ignores controls, `[data-interactive]`, `[data-no-advance]`, canvases and text selections.

### Presenter protocol

`presenter.html` opens a second window. Both windows join a `BroadcastChannel` named `opensci:<deck-id>`.

- The deck broadcasts a `PresenterState`: `index`, `total`, `slideTitle`, `chapter`, `notes`, `nextTitle`, `nextNotes`, `step`, `steps`, `elapsed`, `running`, `timerStarted`, `black`, `clock`. It broadcasts on every change and once per second.
- The presenter sends `hello` on load and commands: `advance`/`next`, `retreat`/`prev`, `first`, `last`, `jump-step`, `black`, `toggle-notes`, `timer:start`, `timer:pause`, `timer:reset`.
- The presenter extrapolates elapsed time between broadcasts; it never renders inside the audience canvas.
- If `BroadcastChannel` is unavailable or the popup is blocked, the deck falls back to the on-deck notes panel and continues alone. Both windows must share an origin (HTTP, not `file://`).

Full detail: `references/presentation-engine/presentation.md`.

### Scene and interaction libraries

- **Scenes** (`engine/src/scenes.ts`): `particleField`, `shaderBackground`, `wireObject`, `dataSculpture`, `dotSphere`, `networkField`. Every scene returns a `SceneHandle` (`el`, `canvas`, `stage`, `fallback`, `setProgress`, `setActive`, `dispose`), caps DPR/density by `ctx.quality`, pauses on hidden/inactive, renders a static frame under reduced motion, and falls back to a CSS field when WebGL is unavailable. `dataSculpture` is the only data-driven scene (bar height = value).
- **Interactions** (`engine/src/interact.ts`): `tabs`, `disclosure`, `revealAnswer`, `rangeControl`, `compareSlider`, `hotspots`, `lightbox`, `stepper`, `timeline`. Roots carry `data-interactive`; state is exposed through `aria-selected`/`aria-expanded`/`aria-live`; native controls provide the keyboard path where possible.
- Scenes and interactions inherit deck tokens, so the art direction is not re-implemented per component.

Full detail: `references/presentation-engine/scenes.md` and `interactions.md`.

### Print / PDF

`?print=1` renders every slide into a vertical `.deck-print` stack at 16:9, hides the HUD, and exposes a print bar with `window.print()`. Factories run with `reducedMotion: true` and `quality: 'low'`; only `enter()` is called and step content prints in its final state. The resulting PDF is the browser's print output — honest raster/vector mix, not a bespoke PDF generator.

## Data flow in the examples

```
data.ts  →  slides/*.ts  →  deck.ts  →  main.ts  →  mountDeck
```

- `data.ts` holds synthetic/demo content and says so in the file header.
- Each slide file owns its markup, SVG, chart and interaction; the deck file only orders them.
- `deck.css` per example defines the art direction; shared tokens live in `design-system/`.
- Charts use ECharts core imports; 3D uses Three.js with `CSS2DRenderer` labels or the scene library.
- V3 examples add fragments, presenter notes, scenes and interaction components: scientific (data sculpture), robotics (network field, reveal answer, range), journal (shader field, stepper, fragments). Signals uses raw `createStage` for its six visual languages; signals and product do not use `[data-step]`.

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
- Playwright smoke suite — deck navigation, overview, notes, hash, landing, editorial report (scientific/robotics/product)
- `scripts/qa.mjs` — per-slide screenshots, overflow/occlusion diagnostics, console/network monitoring, interaction assertions, PASS/FAIL verdict
- `scripts/check-assets.mjs` — asset manifest schema, vendored files, sha256, score/license policy, per-work uniqueness, `data-asset-id` references
- `scripts/audit-visual.mjs` — browser audit: background/type systems, card variance, asset usage and hashes, responsive overflow, console/network, PASS/FAIL verdict
- `scripts/perf-audit.mjs` — **specified contract**, load/navigation latency, FPS, heap growth, WebGL fallback; if absent, its verdict is `NOT_RUN`
- `scripts/deck-audit.mjs` — **specified contract**, fragment coverage, notes/presenter wiring, scene fallback, interaction state, keyboard help; if absent, `NOT_RUN`

`references/presentation-engine/performance.md` defines the budgets and how to read each verdict. A script can fail a work but cannot pass composition or hierarchy; those remain human-signed from screenshots.

## Deliberate constraints

- No client-side framework: the deck runtime is small, direct DOM code.
- No server rendering: the artifact is static and portable.
- No CMS: content lives in typed TypeScript so it can be reviewed and diffed.
- No hidden data: every synthetic number is labelled in the deck and in `data.ts`.
