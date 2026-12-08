# Interaction Components

`engine/src/interact.ts` ships nine content-agnostic components. They inherit the
deck's tokens (`--fg`, `--accent`, `--rule`, `--font-mono`, …), so the same
component looks native in any art direction. Every root carries
`data-interactive`, which excludes it from click-to-advance.

```ts
import {
  tabs, disclosure, revealAnswer, rangeControl,
  compareSlider, hotspots, lightbox, stepper, timeline,
} from '../../engine/src';
```

Shared rules:

- Every component is keyboard-operable and exposes state through ARIA
  (`aria-selected`, `aria-expanded`, `aria-live`) and a visible class
  (`is-active`).
- Every component has a readable static default state. An interaction must not be
  the only way to reach the argument.
- `prefers-reduced-motion` disables CSS transitions in `interact.css`; the
  components themselves do not animate layout.
- Do not put a whole slide's content behind an interaction. Use a component for
  one decision the audience should make.

## tabs

```ts
const view = tabs({
  label: 'Data basis',
  items: [
    { id: 'raw', label: 'Raw', panel: rawTable },
    { id: 'model', label: 'Model', panel: modelChart },
  ],
  initial: 0,
  onChange: (item, index) => {},
});
host.append(view.el);
view.select(1);        // programmatic; focus stays where it is
view.current();        // 1
```

- Markup: `role="tablist"` root, one `role="tab"` button + one `role="tabpanel"`
  per item. Panels use `hidden`; buttons use `aria-selected` and `aria-controls`.
- Keyboard inside the tab row: `→`/`↓` next, `←`/`↑` previous (wrapping), `Home`
  first, `End` last. Roving `tabindex` keeps one tab in the page tab order.
- `select(index, true)` also moves focus.
- Use for alternative views of one object (raw/model, before/after, methods).
  Do not use tabs for a sequence; that is `stepper`.

## disclosure

```ts
const caveats = disclosure({
  summary: 'Limitations (3)',
  body: h('p', null, 'No field validation; n = 18 cores; …'),
  open: false,
});
```

Native `<details>/<summary>` with `data-interactive`. Keyboard behavior is the
browser's: `Enter`/`Space` toggles when the summary is focused. Use for
secondary caveats, methods, or credits. Do not hide the main claim in a closed
disclosure.

## revealAnswer

```ts
const answer = revealAnswer({
  prompt: 'Show the answer',
  hint: 'Question from the audience',
  answer: h('p', null, 'Because the mixed layer is shallow in spring.'),
});
host.append(answer.el);
answer.reveal();  // programmatic open
answer.hide();
```

- Button with `aria-expanded` + `aria-controls`; panel with `hidden` and
  `aria-live="polite"`; root `data-state="hidden" | "revealed"`.
- Clicking toggles the panel and changes the button label to `收起答案`. Opening
  moves focus to the button (no scroll) so the new text is announced.
- Use for a predicted answer in a teaching talk. Do not use it to gate evidence
  the audience needs to follow the argument.

## rangeControl

```ts
const threshold = rangeControl({
  label: 'Threshold (mg/kg)',
  min: 0, max: 10, step: 0.5, value: 4,
  format: (v) => `${v.toFixed(1)} mg/kg`,
  onInput: (v) => redraw(v),
});
host.append(threshold.el);
threshold.set(6);          // updates the output and fires onInput
threshold.value();         // 6
```

- Native `<input type="range">` with `aria-label`; an `<output>` with
  `aria-live="polite"` shows the formatted value.
- Keyboard is native: arrows step, `Home`/`End` jump, `PageUp`/`PageDown` move in
  larger increments.
- Use when one continuous parameter changes the picture and the audience should
  feel the sensitivity. Label units in `format`, not in a caption far away.
- Do not use it for precise data entry or for more than one parameter on a
  slide.

## compareSlider

```ts
const compare = compareSlider({
  before: { src: './assets/control.webp', alt: 'Before treatment', label: 'CONTROL' },
  after: { src: './assets/treated.webp', alt: 'After treatment', label: 'TREATED' },
  initial: 50,
  label: 'Drag to compare control and treated cores',
});
```

- `figure.ix-compare[data-interactive]` with two stacked images; the after image
  is clipped by `--ix-pos`. A transparent full-size range input drives the
  position, so keyboard arrows work natively.
- Always give each image an alt text and a short visible label. Both images must
  share framing and scale; a different crop makes the comparison dishonest.
- Use for a real before/after pair where the difference is the argument. Do not
  use it for two unrelated images or as a decorative reveal.

## hotspots

```ts
const pins = hotspots({
  src: './assets/cell-map.webp',
  alt: 'Annotated micrograph of a sediment core',
  points: [
    { x: 42, y: 36, label: 'Aggregate', body: 'A 120 µm cluster of fibers.' },
    { x: 68, y: 58, label: 'Film', body: 'A thin polymer film, 8 µm.' },
  ],
});
```

- Pins are numbered buttons with `aria-label="1. Aggregate"`,
  `aria-expanded` and `aria-controls`; the popover is `role="dialog"` with the
  point label as its accessible name.
- Clicking a pin closes the others and toggles its popover; `Escape` closes and
  returns focus to the pin. Clicking elsewhere does not close the popover — add
  an outside-click handler if the slide needs one.
- Use for an annotated specimen with ≤ 8 points. Do not use it for a map with
  dozens of sites or for coordinates that need precision; use a chart or table.

## lightbox

```ts
const zoom = lightbox();
image.addEventListener('click', () => zoom.open(src, alt, 'Plate 3 · 1843'));
```

- Singleton `<dialog>` appended to `document.body`; `open()` calls
  `showModal()`, sets the image and optional caption. The close button, backdrop
  click and native `Escape` close it; the dialog supplies the focus trap and
  `::backdrop`.
- Use for inspecting a plate or chart at full size. Do not use it as the only
  way to read a chart; the slide must remain legible without opening it.

## stepper

```ts
const flow = stepper({
  label: 'Pipeline',
  steps: [
    { title: 'Frame', body: 'Write the claim and its evidence.' },
    { title: 'Structure', body: 'Order the beats.' },
    { title: 'Compose', body: 'Build the page.' },
  ],
  onChange: (index) => {},
});
host.append(flow.el);
flow.go(2);
flow.current();  // 2
```

- Header with `aria-live` counter, previous/next buttons (disabled at the ends),
  a `role="tablist"` row of step tabs (`aria-selected`, roving `tabindex`) and an
  `aria-live` panel.
- Keyboard: `Tab` reaches the tabs and the prev/next buttons; `Enter`/`Space`
  activates. Unlike `tabs()`, the stepper does not implement arrow-key roving on
  its tab row. Keep the step count small enough that tabbing is acceptable, or
  add arrow handling in the slide if the talk depends on it.
- Use for a process with ordered stages where the audience should stop at each
  one. Do not use it for alternative views (use `tabs`).

## timeline

```ts
const history = timeline({
  label: 'Method history',
  items: [
    { id: '1843', label: 'Sediment traps', meta: '1843', body: 'First moored trap series.' },
    { id: '1972', label: 'Box corers', meta: '1972', body: '…' },
    { id: '2004', label: 'In-situ pumps', meta: '2004', body: '…' },
  ],
});
```

- Track `role="tablist"` with one `role="tab"` button per item; the detail block
  is `aria-live="polite"`. Roving `tabindex`; `ArrowRight` / `ArrowLeft` cycle
  through items and move focus.
- Use for a chronology where one event is examined at a time. Do not use it for
  a two-date comparison; a `compareSlider` or a simple annotated rule is clearer.

## Choosing a component

| Content question | Component |
|---|---|
| Two or three readings of the same object | `tabs` |
| One parameter changes the result | `rangeControl` |
| Before/after with identical framing | `compareSlider` |
| A process with ordered stages | `stepper` |
| A chronology with detail per event | `timeline` |
| An annotated image | `hotspots` |
| Evidence needs full-size inspection | `lightbox` |
| Secondary caveats | `disclosure` |
| A predicted answer | `revealAnswer` |

If none of these matches the argument, build a bespoke control, but keep the same
contract: `data-interactive`, a keyboard path, visible state feedback, reduced
motion, and a readable default. See
[`../visual-engine/card-grammar.md`](../visual-engine/card-grammar.md) for how
interactive modules sit inside the card grammar, and
[`../interaction-patterns/catalog.md`](../interaction-patterns/catalog.md) for
pattern selection beyond the shipped components.
