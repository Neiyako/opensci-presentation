# Usage

## Two ways to work

### 1. With an agent (recommended)

Install the skill, then describe the talk. A useful brief names the audience, the decision they must make, the evidence you actually have, and the time limit.

```
用 opensci-presentation 把这份研究做成 12 分钟的会议报告。
读者是沉积地球化学方向的审稿人；
核心主张：微塑料在盐跃层下方富集，而不是均匀混合。
数据在 data/cores.csv，误差棒已有。
不要编造结论；没有野外验证的地方标 NOT DONE。
```

The main skill routes to sub-skills: content analysis → storytelling → art direction → design language → layout → motion/interaction → engineering → visual QA. It should not jump straight to markup. If the deck should change visual style across chapters, read `skills/style-atlas/SKILL.md` after the narrative is fixed and write a rotation schedule before layout.

If the brief is missing evidence, the correct response is to ask for it or mark the gap, not to invent a number.

### 2. By hand

Read `SKILL.md` for the routing table, then the sub-skill that matches the task. The examples are complete, working references; copy the closest one and replace its data and art direction.

## Artifact modes

The engine builds two kinds of artifact. Decide the mode before art direction; it changes the composition contract, the QA baseline and the delivery format.

| Mode | When | Composition |
| --- | --- | --- |
| `deck` | Talks, defenses, pitches | Fixed 1600×900 logical canvas, one transform scale. A phone gets the whole canvas scaled, not a reflow; a phone-first brief must use `report`. |
| `report` | Research reports, editorial pages, interactive showcases | Scroll document built with CSS Grid/Flexbox. Desktop and mobile reflow are both first-class and both audited. |

Declare the mode on the root element with `data-artifact="deck"` or `data-artifact="report"`. A report may not declare an exception for mobile; a deck may document a reflow exception.

## Start a new deck

```
my-talk/
├─ index.html          module entry
├─ main.ts             imports CSS + mountDeck
├─ deck.ts             slide list + metadata
├─ deck.css            art direction for this deck
├─ data.ts             typed content (label synthetic data)
└─ slides/
   ├─ cover.ts
   ├─ problem.ts
   └─ …
```

`index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My Talk</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

`main.ts`:

```ts
import '../../design-system/typography/fonts.css';
import '../../design-system/typography/type.css';
import '../../design-system/materials/materials.css';
import '../../engine/src/styles/base.css';
import '../../design-system/colors/themes.css';
import '../../design-system/grids/grid.css';
import '../../design-system/spacing/utilities.css';
import '../../layouts/layouts.css';
import '../../components/styles/components.css';
import './deck.css';
import { mountDeck } from '../../engine/src';
import { myDeck } from './deck';

mountDeck(myDeck);
```

`deck.ts`:

```ts
import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { problem } from './slides/problem';

export const myDeck: DeckOptions = {
  id: 'my-talk',
  title: 'My Talk',
  theme: 'scientific',
  slides: [cover, problem],
};
```

A slide:

```ts
import { h } from '../../../engine/src';
import type { SlideFactory } from '../../../engine/src';

export const problem: SlideFactory = (ctx) => {
  ctx.root.append(
    h('section', { class: 'slide my-problem' },
      h('p', { class: 'my-eyebrow' }, '02 / PROBLEM'),
      h('h2', { class: 'my-title' }, '盐跃层下方，浓度不是均匀的'),
      h('p', { class: 'my-lede' }, '…'),
    ),
  );
};
```

Add `enter/leave/dispose` only when the slide owns resources (charts, 3D, timers, RAF). Use `ctx.signal` for listeners.

Complete entries to copy: `examples/scientific/` (research), `examples/robotics/` (engineering), `examples/journal/` (system demo with fragments, presenter notes and scenes), `examples/signals/` (six visual languages), `examples/product/` (product narrative) and `examples/editorial/` (responsive report).

## V3 authoring

### Fragments

`[data-reveal]` plays on slide entrance. `[data-step]` waits for the speaker and is revealed one step at a time:

```ts
factory: ({ root }) => {
  root.append(
    h('h1', { 'data-reveal': 'clip' }, 'Microplastics at the tidal margin'),
    h('p', { 'data-step': '1', 'data-step-anim': 'up' }, 'The claim: enrichment below the halocline.'),
    h('p', { 'data-step': '2', 'data-step-anim': 'blur' }, 'The method: 18 cores, 0.5 cm slices.'),
    h('figure', { 'data-step': '3', 'data-step-anim': 'scale' }, chart),
  );

  let scene: SceneHandle | null = null;
  return {
    enter: () => { scene = dataSculpture(ctx, host, { values }); },
    step: (n, direction) => scene?.setProgress(n / 3),
    leave: () => scene?.setActive(false),
    dispose: () => scene?.dispose(),
  };
};
```

- Step numbers start at 1; `0`/negative are base content.
- `step(n, direction)` receives the visible-step count after the change (1 on entry when `autoStep` is on), not a zero-based index.
- `Shift + →` reveals all fragments and changes slide; `Shift + ←` changes slide without replaying them.
- Build step DOM in the factory, not in `enter()`; steps are collected before `enter` runs.
- Read `references/presentation-engine/fragments.md` for the queue, attributes and common mistakes.

### Mount a Three.js scene

```ts
import { h, networkField } from '../../engine/src';
import type { SceneHandle } from '../../engine/src';

const host = h('div', { class: 'my-scene' });
ctx.root.append(host);
let net: SceneHandle | null = null;

return {
  enter: () => {
    net = networkField(ctx, host, {
      nodes: SUBSYSTEMS,   // { id, x, y, z }
      edges: CONNECTIONS,  // { from, to }
      palette: ['#0d5c50', '#c98a2e', '#8fb9c9'],
      ariaLabel: 'ORCA-1 subsystem network',
    });
  },
  step: (n) => net?.setProgress(n / 3),
  leave: () => net?.setActive(false),
  dispose: () => net?.dispose(),
};
```

The scene must answer a named content question, fall back to a CSS field when WebGL is unavailable, and dispose its GPU resources. See `references/presentation-engine/scenes.md` for the content-purpose checklist and the six scene contracts.

### Use an interaction

```ts
import { tabs, rangeControl } from '../../engine/src';

const view = tabs({
  label: 'Data basis',
  items: [
    { id: 'raw', label: 'Raw', panel: rawTable },
    { id: 'model', label: 'Model', panel: modelChart },
  ],
});
const threshold = rangeControl({
  label: 'Threshold (mg/kg)',
  min: 0, max: 10, step: 0.5, value: 4,
  format: (v) => `${v.toFixed(1)} mg/kg`,
  onInput: (v) => redraw(v),
});

host.append(view.el, threshold.el);
```

Every component is keyboard-operable, exposes state through ARIA, and marks its root `data-interactive` so click-to-advance does not fire. The slide still needs a readable default state. See `references/presentation-engine/interactions.md`.

### Presenter workflow

1. Put speaker text in `SlideMeta.notes`; never in the slide factory's visible markup.
2. Press `P` to open `presenter.html`; move it to the second display.
3. Both windows must be on the same origin (`http://127.0.0.1:5173` or one deployed origin). `file://` will not connect.
4. The presenter shows current/next slide, notes, step count, timer and black state. `Space`/`→` advances fragments before slides.
5. If the popup or `BroadcastChannel` fails, the deck falls back to the notes panel (`N`) and keeps working.
6. Press `T` to start/pause the timer, `B` for black, `R` to reset.

### V3 keyboard

| Key | Action |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | next fragment, then next slide |
| ← / ↑ / Backspace / PageUp | previous fragment, then previous slide |
| Shift + → / Shift + ← | skip fragments and change slide |
| Home / End | first / last slide |
| G / O | overview |
| N / S | speaker notes |
| P | presenter window |
| F | fullscreen |
| H | toggle HUD while presenting |
| B | black screen |
| T | start / pause timer |
| ? | shortcut help |
| Esc | exit black / close overlay |

### V3 audits

```bash
npm run check         # tsc + project/file/catalogue/asset checks
npm run test          # Playwright smoke suite
npm run qa            # per-slide screenshots, overflow, console/network, interactions
npm run audit:assets  # asset manifest validation
npm run audit:visual  # browser visual audit (dev server running)
npm run build         # static output
```

For a WebGL deck, run the performance and page audits while the dev server is running:

```bash
npm run perf
npm run audit:deck
```

Evidence lands in `qa/perf/` and `qa/deck-audit/`. The `qa` harness covers scientific, robotics, east-climate, product, journal and signals.

### ACQAS release gate

For a work that must ship, ACQAS binds the brief to evidence instead of trusting a checklist:

```bash
npm run acqas -- init --work <work> --mode strict --artifact deck --request path/to/brief.md
npm run acqas -- validate --work <work>
npm run acqas -- scan --work <work>
BASE_URL=http://127.0.0.1:5173 npm run acqas:motion -- --work <work>
BASE_URL=http://127.0.0.1:5173 npm run acqas:probes -- --work <work>
npm run acqas -- gate --work <work>
npm run acqas -- report --work <work>
```

`validate` rejects an unmapped brief sentence, a missing module quote, a changed request hash, a removed requirement, a stale evidence file, and a `MUST` that is only `IMPLEMENTED`. `gate` requires the applicable deck/report audit, motion pixel proof, interaction/presenter/fragment probes, performance evidence for WebGL, and a two-round `critic.json`. `report` writes `qa/acqas/<work>/delivery-report.md` with one of four verdicts. The protocol and field rules are in `references/acqas/`.

The three pressure-test works are rebuilt from simulated briefs:

```bash
npm run acqas:pressure
```

They prove the gate rejects incomplete delivery; they do not claim a third-party agent was tested.

### Build an editorial report

Start from `examples/editorial/`. The root declares the mode and the visual contract the audits will check:

```html
<html
  lang="zh-CN"
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="11">
```

`data-bg-systems` must name 2–3 ids, `data-type-systems` 3–5 ids, and `data-font-count` is the number of font families actually rendered (5–15). Sections declare `data-bg-system`, content blocks declare `data-type-system`, cards declare `data-card`, `data-shape` and `data-grid`, and every image declares `data-asset-id`.

Any work that uses images ships a manifest next to its root: `<work>/assets.manifest.json` for a report, `assets/manifest.json` for a deck. Every item records a unique id, local file, source page, license, author, sha256 hash, score and its one usage. The editorial report's ledger is `examples/editorial/assets.manifest.json`; the format is specified in `references/visual-engine/README.md` and `references/visual-engine/asset-manifest.schema.json`.

Audit the report:

```bash
npm run audit:assets   # static: manifest fields, files, hashes, scores, licenses, one use each
npm run audit:visual   # browser: examples/editorial/ at desktop and mobile; dev server running
```

Expected evidence on the shipped example: `audit:assets` reports 1 manifest, 6 items and 12 checks PASS; `audit:visual` reports PASS with 11 faces, 3 background systems, 5 font-color systems, 10 cards, 6 image usages, 0 duplicates, 0 overflow and 0 console errors at 1440×1000 and 390×844. The browser audit writes `qa/visual/editorial/audit.json` and screenshots. For another work, call the script with `node scripts/audit-visual.mjs --url <dev-url>/<work>/ --name <work> --require-manifest <work>/assets.manifest.json`.

## Choose the visual world

Do not start from a palette. Start from the materials of the subject:

- A sediment-core paper → cores, depth, rulers, field tags, lab notebook.
- A robot → test rigs, wiring, tolerances, failure tables.
- A product → a stage, a demo, a price, a user's hand.

Then read `skills/art-direction/SKILL.md` and write the rules down before coding. Each work needs 5–15 typefaces with named roles, 2–3 layered background systems and 3–5 font-color systems with jobs; see `references/visual-engine/README.md`.

## Content honesty

- Measured, simulated, designed, assumed and missing are different states. Use the labels.
- Synthetic demo data must be labelled in the deck and in `data.ts`.
- “NOT DONE”, “assumed”, “no field validation” is stronger than a fabricated number.
- Every chart needs a source line and a sample size.
- Every interaction must have a static, readable default state.
- Every image is used once per work. A re-crop, flip or re-encode of the same binary is not a new asset; each asset carries its source, license, hash and score in the manifest.

## Presenting

| Key | Action |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | next fragment, then next slide |
| ← / ↑ / Backspace / PageUp | previous fragment, then previous slide |
| Shift + → / Shift + ← | skip fragments and change slide |
| Home / End | first / last |
| G / O | overview |
| N / S | speaker notes |
| P | presenter window |
| F | fullscreen |
| H | toggle HUD while presenting |
| B | black screen |
| T | timer |
| ? | shortcut help |
| Esc | exit black / close overlay |

The URL hash restores the slide after a refresh. Open `presenter.html` from the HUD or press `P`; use a second display for the presenter window. The HUD fades after 2.6 s in fullscreen and returns on pointer movement; `H` toggles it manually.

## Export

- PDF: open `?print=1` and print from the browser; step content prints in its final state, WebGL is static or omitted.
- Offline: `npm run build`, then `npm run serve` or any static server.
- Handout: print the same view with “background graphics” enabled.

## QA before delivery

1. `npm run check`
2. `npm run test`
3. `npm run qa`
4. For a report: `npm run audit:assets` and `npm run audit:visual`.
5. For a WebGL deck: `npm run perf` (or a documented manual FPS/latency/memory trace); a missing venue is `NOT_RUN`, not a pass.
6. Look at the contact sheet yourself; do not trust a zero-error console alone.
7. Walk every fragment with `→`, skip with `Shift + →`, open the presenter window, and check the print view.
8. Fix, then re-capture the changed slides.

A deck is not done because it compiles. It is done when every slide has been looked at at 1600×900, every fragment has been advanced and skipped, and every interaction has been used.
