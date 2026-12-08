# Presentation Engine — V3 module contract

This directory documents the runtime that turns a deck from a sequence of pages
into a live presentation: fragments (animation steps), presenter sync, the
Motion Design Engine (one clock for continuous motion), scene library,
interaction components, container systems, performance budgets and audit hooks.

`references/visual-engine/` remains the visual composition contract
(backgrounds, type, cards, assets). This directory owns **time, interaction and
space**.

| Module | Source | Owns |
|---|---|---|
| Presentation Engine | `engine/src/deck.ts` | stage, layers, transitions, navigation, overview, notes, black screen, full screen, print, timer |
| Animation Orchestration | `engine/src/steps.ts`, `engine/src/motion.ts` | `[data-step]` fragments, `[data-reveal]` entrance, step queue, skip |
| Motion Design Engine | `engine/src/motion/` | one clock/pointer/pause model, quality tiers, particles, lines, ambient backgrounds, kinetic type, scroll motion, cinematic transitions, 3D curves |
| Presenter Link | `engine/src/presenter.ts` | second-window state, notes, clock, step, black screen, commands |
| Interaction Components | `engine/src/interact.ts` | tabs, disclosure, reveal, range, compare, hotspots, lightbox, stepper, timeline |
| Three.js Scene Library | `engine/src/scenes.ts` | particle field, shader background, wire object, data sculpture, dot sphere, network |
| Stage / WebGL | `engine/src/three.ts` | renderer, resize, RAF, disposal, quality |
| Chart Visualization | `engine/src/charts.ts` | ECharts core registration and token bridge |
| Background Generator | `design-system/backgrounds/backgrounds.css` | paper/cyan/ink systems, mesh, aurora, noise, liquid |
| Container Shape Library | `design-system/cards/cards.css` | square, cut, arch, circle, ticket, organic, hex, layered, type panel, image, borderless |
| Layout Composition | `layouts/layouts.css`, `design-system/grids/grid.css` | editorial, split, free, diagonal, radial, overlap, masonry, bento |
| Typography System | `design-system/typography/` | families, roles, scales |
| Screenshot Critic | `scripts/qa.mjs`, `scripts/audit-visual.mjs`, `scripts/shots.mjs` | per-slide screenshots, overflow/occlusion, composition variance, verdict |
| Performance Auditor | `scripts/perf-audit.mjs` | load, navigation latency, FPS, heap growth, WebGL fallback |

A work may use fewer modules; it may not skip the gates owned by the ones it uses.

## Docs

| File | Read when |
|---|---|
| [fragments.md](fragments.md) | Defining steps, wiring `lifecycle.step`, debugging skip/queue behavior |
| [presentation.md](presentation.md) | Live talk: fullscreen HUD, overview, black screen, presenter link, timer, print, recovery |
| [interactions.md](interactions.md) | Choosing or auditing a shipped interaction component |
| [scenes.md](scenes.md) | Mounting a Three.js scene, its fallback, progress and disposal |
| [backgrounds.md](backgrounds.md) | Choosing mesh/aurora/noise/liquid fields, layer counting, readability |
| [containers.md](containers.md) | Choosing card shapes, grid structures and layout primitives |
| [performance.md](performance.md) | Budgets, QA commands, audit verdicts, WebGL checklist |
| [motion-engine.md](motion-engine.md) | Building continuous motion: orchestrator contract, particles, lines, backgrounds, kinetic type, scroll, transitions, gallery, audit |

## Minimal contract

```ts
import { h, dataSculpture } from '../../engine/src';
import type { SceneHandle, SlideMeta } from '../../engine/src';

export const methods: SlideMeta = {
  id: 'methods',
  title: 'Sampling and analysis',
  notes: '60 s. The point: abundance is not uniform with depth.',
  factory: (ctx) => {
    let scene: SceneHandle | null = null;
    ctx.root.append(
      h('h2', { 'data-reveal': 'clip' }, 'Sampling and analysis'),
      h('p', { 'data-step': '1' }, 'Eighteen cores, sliced at 0.5 cm.'),
      h('p', { 'data-step': '2' }, 'Abundance peaks below the halocline.'),
    );
    return {
      enter: () => { scene = dataSculpture(ctx, ctx.root, { values }); },
      step: (n) => scene?.setProgress(n / 2),
      leave: () => scene?.setActive(false),
      dispose: () => scene?.dispose(),
    };
  },
};
```

## Steps vs. reveals

- `[data-reveal]` = entrance animation when the slide appears. All reveal
  elements play immediately after the transition.
- `[data-step="n"]` = fragment advanced by the speaker. Step elements are
  **not** played by the slide entrance; they start hidden (`opacity: 0`,
  `inert`, `aria-hidden`) and are revealed one step at a time.
- Step numbers start at `1`. `0` and negative numbers are treated as base
  content.
- The Deck auto-detects `steps = max(data-step)`; `SlideMeta.steps` can reserve
  extra steps for lifecycle-only scenes.
- `→ / Space / click` = next fragment, then next slide.
- `← / Backspace` = previous fragment, then previous slide.
- `Shift + → / ←` = skip fragments and change slide.
- `1`–`9` are not bound; use the step dots in the HUD or the presenter window.
- `deck.finishSteps()` reveals the rest immediately; `deck.jumpStep(n)` jumps.
- A slide may return `{ step(step, direction) }` from its factory. It runs after
  a fragment is revealed or rewound — use it to drive a 3D camera, chart series
  or scene progress.

## Keyboard

| Key | Action |
|---|---|
| `→` `↓` `Space` `PageDown` `Enter` | next fragment / next slide |
| `←` `↑` `Backspace` `PageUp` | previous fragment / previous slide |
| `Shift + →` / `Shift + ←` | skip fragments and change slide |
| `Home` / `End` | first / last slide |
| `G` / `O` | overview with captured thumbnails |
| `N` / `S` | speaker notes |
| `P` | presenter window |
| `F` | fullscreen presentation mode |
| `H` | toggle HUD while presenting |
| `B` | black screen |
| `T` | start / pause timer |
| `?` | shortcut help |
| `Esc` | exit black screen / close overlay |

In fullscreen the HUD fades after 2.6 s without pointer movement and returns on
pointer move or key press. The progress bar stays.

## Presenter link

`presenter.html` joins `BroadcastChannel("opensci:<deck-id>")`. The deck
broadcasts slide, step, notes, next slide, elapsed time, black state and wall
clock; the presenter sends `advance`, `retreat`, `first`, `last`, `jump-step`,
`black`, `toggle-notes` and timer commands. The presenter never displays inside
the audience canvas; notes stay in the presenter window or the on-deck notes
panel (N).

## Scene library

```ts
import {
  particleField, shaderBackground, wireObject,
  dataSculpture, dotSphere, networkField,
} from '../../engine/src';

const handle = dataSculpture(ctx, host, {
  values: [12, 18, 9, 24],
  palette: ['#e64b35', '#332288', '#e69f00'],
});
handle.setProgress(0.5);  // content state, e.g. step progress
handle.setActive(false);  // pause when leaving the slide
handle.dispose();         // GPU + DOM release
```

Every scene:

- falls back to a CSS field when WebGL is unavailable (`data-mode="fallback"`);
- caps DPR and particle density by `ctx.quality`;
- pauses on `document.hidden` and `setActive(false)`;
- disposes geometries, materials and textures from the slide's `dispose` hook; pointer/resize listeners use `ctx.signal`;
- renders a static frame under `prefers-reduced-motion`.

The scene must explain content. A rotating object with no argument is a defect.
See [scenes.md](scenes.md) for the content-purpose checklist.

## Interaction components

```ts
import { tabs, compareSlider, rangeControl, hotspots, lightbox, stepper } from '../../engine/src';

const tabbed = tabs({ label: '数据口径', items: [{ id: 'raw', label: '原始', panel: chartA }, ...] });
const compare = compareSlider({ before: {...}, after: {...}, initial: 50 });
const range = rangeControl({ label: '阈值', min: 0, max: 10, value: 4, onInput: draw });
const pins = hotspots({ src, alt, points: [{ x: 42, y: 36, label: '转录', body: '…' }] });
const shots = stepper({ label: '流程', steps: [{ title: '采样', body: '…' }, ...] });
```

All components set `data-interactive`, are keyboard operable, expose
`aria-selected` / `aria-expanded` / `aria-live` feedback, and respect reduced
motion. The deck's click-to-advance ignores anything inside `[data-interactive]`.
See [interactions.md](interactions.md) for every component's API and constraints.
