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

## Choose the visual world

Do not start from a palette. Start from the materials of the subject:

- A sediment-core paper → cores, depth, rulers, field tags, lab notebook.
- A robot → test rigs, wiring, tolerances, failure tables.
- A product → a stage, a demo, a price, a user's hand.

Then read `skills/art-direction/SKILL.md` and write the rules down before coding. Each deck needs at least three type voices, three background treatments and two accent hues with jobs.

## Content honesty

- Measured, simulated, designed, assumed and missing are different states. Use the labels.
- Synthetic demo data must be labelled in the deck and in `data.ts`.
- “NOT DONE”, “assumed”, “no field validation” is stronger than a fabricated number.
- Every chart needs a source line and a sample size.
- Every interaction must have a static, readable default state.

## Presenting

| Key | Action |
| --- | --- |
| → / Space / N | next |
| ← / B | previous |
| Home / End | first / last |
| G / O | overview |
| S | speaker notes |
| P | presenter window |
| F | fullscreen |
| T | timer |
| ? | shortcut help |

The URL hash restores the slide after a refresh. Open `presenter.html` from the HUD or press `P`; use a second display for the presenter window.

## Export

- PDF: open `?print=1` and print from the browser.
- Offline: `npm run build`, then `npm run serve` or any static server.
- Handout: print the same view with “background graphics” enabled.

## QA before delivery

1. `npm run check`
2. `npm run test`
3. `npm run qa`
4. Look at the contact sheet yourself; do not trust a zero-error console alone.
5. Fix, then re-capture the changed slides.

A deck is not done because it compiles. It is done when every slide has been looked at at 1600×900 and every interaction has been used.
