# Architecture

OpenSci Presentation is an MPA: one landing page and three independent deck entries, all built by Vite from a shared engine and design system. There is no backend and no runtime API.

## Directory map

```
opensci/
├─ SKILL.md                  main Agent Skill (routing + hard rules)
├─ skills/                   20 sub-skills, one SKILL.md each
├─ references/               on-demand knowledge: styles, layouts, palettes, QA rubric…
├─ design-system/            tokens, fonts, type, color themes, materials, grids
├─ engine/src/               deck runtime, transitions, charts, 3D, presenter
├─ components/               reusable chart/component code + CSS
├─ layouts/                  shared layout primitives
├─ examples/
│  ├─ scientific/            benchmark A — research talk
│  ├─ robotics/              benchmark B — engineering defense
│  └─ product/               benchmark C — product narrative
├─ assets/previews/          WebP stills of real builds (landing page)
├─ scripts/                  QA capture, interaction test, project checks, installer
├─ tests/                    Playwright smoke suite
├─ docs/                     install, usage, skills index, architecture, QA, credits
└─ qa/                       evidence output (screenshots, report, verdict; git-ignored)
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

## Offline

- `base: './'` in Vite.
- Fonts are bundled from `@fontsource` (no CDN).
- All examples use local assets.
- `dist/` can be served by any static server or opened through `npm run serve`.

## Quality gates

- `tsc --noEmit`
- `scripts/check-project.mjs` — skill frontmatter, file set, catalogue counts, placeholder/remote-asset scan, synthetic-data labels
- Playwright smoke suite — deck navigation, overview, notes, hash, landing
- `scripts/qa.mjs` — per-slide screenshots, overflow/occlusion diagnostics, console/network monitoring, interaction assertions, PASS/FAIL verdict

## Deliberate constraints

- No client-side framework: the deck runtime is small, direct DOM code.
- No server rendering: the artifact is static and portable.
- No CMS: content lives in typed TypeScript so it can be reviewed and diffed.
- No hidden data: every synthetic number is labelled in the deck and in `data.ts`.
