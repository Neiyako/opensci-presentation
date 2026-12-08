# Fragments (Steps)

Fragments are progressive disclosure controlled by the speaker. A fragment is not
an entrance animation: `[data-reveal]` plays when the slide appears, `[data-step]`
waits for the speaker.

Use fragments when the argument has an order the audience must follow (build a
chart series, expose a failure mode, then name the fix). If the final state is
readable and order does not matter, use one reveal instead.

## Contract

| Attribute | Values | Effect |
|---|---|---|
| `data-step` | integer ≥ 1 | Fragment index. `0`, negative and non-numeric values are base content. |
| `data-step-anim` | `up down left right fade scale blur clip line mask` | Entrance variant; defaults to `up`. |
| `data-step-delay` | milliseconds | Extra delay inside the step. |
| `data-step-dur` | milliseconds | Duration override; default 720 ms. |
| `data-reveal` | `up down left right fade scale blur clip line` | Slide entrance only. Elements that also carry `data-step` are excluded from the entrance reveal. |

Multiple elements may share one step number. They reveal together in DOM order
with an extra `index * 70 ms` stagger. Step 1 is visible when the slide arrives
(`autoStep` default); later fragments wait for the speaker. Set
`autoStep: false` on `SlideMeta` when the first fragment must be a deliberate
surprise. `SlideMeta.steps` can declare reserved steps when a slide needs
`lifecycle.step` events without hiding DOM content:

```ts
export const methods: SlideMeta = {
  id: 'methods',
  title: 'Sampling and analysis',
  steps: 3,              // lifecycle-only steps
  factory: (ctx) => { /* … */ },
};
```

The slide's total is `max(declared, max(data-step))`. The HUD shows step dots
for totals up to 10 and the presenter always shows `STEP n/total`.

## Runtime behavior

- Before the layer becomes visible, `prepareSteps` adds `is-step-pending` plus
  `inert` and `aria-hidden="true"` to every `[data-step]` element above step 1.
  Step 1 stays visible unless `SlideMeta.autoStep === false`. The pending class
  sets `opacity: 0` and `pointer-events: none`; layout is preserved so the final
  composition never shifts.
- `revealStep(root, n)` selects every `[data-step="n"]`, removes the pending
  state, and runs the variant with `EASE_OUT`. Inline animation styles are
  cleared after the animation settles.
- `hideStep(root, n)` restores the pending state. `revealAllSteps(root)` activates
  every pending element immediately.
- Under `prefers-reduced-motion: reduce`, elements are activated without an
  animation. The step logic still runs, so `lifecycle.step` still fires.
- Hidden steps are not keyboard-focusable and are absent from the accessibility
  tree because of `inert`/`aria-hidden`. Do not replace this with `display: none`;
  it would shift the final layout.

## `lifecycle.step`

A slide factory may return `step(step, direction)`. It runs after a fragment is
revealed or rewound:

```ts
factory: ({ root }) => {
  let scene: SceneHandle | null = null;
  return {
    enter: () => { scene = dataSculpture(ctx, host, { values }); },
    step: (step, direction) => {
      // step = visible fragment count; 1 on entry when autoStep is on
      scene?.setProgress(step / 4);
      direction; // 'forward' | 'back'
    },
    leave: () => scene?.setActive(false),
    dispose: () => scene?.dispose(),
  };
};
```

The argument is a count, not a zero-based index: `0` before the first fragment,
`1` after the first. Hook errors are logged and do not break navigation. Keep the
hook synchronous or short; long async work delays the step queue.

## Queue semantics

- `nextStep()` / `prevStep()` append to an internal `stepQueue`, so rapid key
  presses apply in order rather than racing.
- `advance()` reveals one fragment; when the slide is complete it changes slide.
  `retreat()` rewinds one fragment; at step 0 it changes slide.
- Empty step numbers are skipped: if a slide has steps 1 and 3 but no 2,
  `advance()` still reaches step 3. Gaps are legal but confusing; number
  contiguously.
- `finishSteps()` reveals every remaining fragment at once and fires
  `step(total, 'forward')`. `Shift + →` does this and then changes slide.
- `jumpStep(n)` walks forward or back through the same queue; it is used by the
  HUD dots and the presenter's `jump-step` command.
- Navigation and step changes are mutually locked during a slide transition.
  `advance()` during a transition is ignored, not queued twice.
- Step state is per slide. Switching slides sets the count to `autoStep`
  (`1` when the slide has fragments, `0` otherwise) and recomputes the total.
  The slide entry fires `lifecycle.step(autoStep, 'forward')` so a scene mounted
  in `enter()` starts in the visible state.

## Keyboard and click

| Input | Behavior |
|---|---|
| `→` `↓` `Space` `PageDown` `Enter` | Next fragment, then next slide |
| `←` `↑` `PageUp` `Backspace` | Previous fragment, then previous slide |
| `Shift + →` | Finish all fragments, then next slide |
| `Shift + ←` | Previous slide, skipping its fragments |
| Step dots in HUD | Jump directly to step `n` (totals ≤ 10) |
| Click / tap on stage | Same as `→`, with guards below |

Click-to-advance is ignored when the pointer started on a button, link, input,
select, textarea, label, `[role="button"]`, `[role="tab"]`, `[role="slider"]`,
`[role="dialog"]`, `[data-interactive]`, `[data-no-advance]`, or `canvas`. It is
also ignored after a drag (> 9 px or > 720 ms), after selecting text, while an
overlay is open, and while the black screen is active. Touch uses horizontal or
vertical swipe thresholds.

The engine's scene library wraps every scene in `[data-interactive]`, so clicking
a scene never advances the deck. A bare `<canvas>` you add yourself is also
excluded by the selector — but a full-bleed canvas will swallow clicks. Mark
decorative canvases `pointer-events: none` or provide a `[data-no-advance]`
container.

## Authoring example

```ts
factory: ({ root }) => {
  root.append(
    h('h1', { 'data-reveal': 'clip' }, 'Microplastics at the tidal margin'),
    h('p', { 'data-step': '1', 'data-step-anim': 'up' }, 'The claim: enrichment below the halocline.'),
    h('p', { 'data-step': '2', 'data-step-anim': 'blur' }, 'The method: 18 cores, 0.5 cm slices.'),
    h('figure', { 'data-step': '3', 'data-step-anim': 'scale' }, chart),
    h('aside', { 'data-step': '4', 'data-step-anim': 'fade', 'data-step-delay': '120' }, 'Limit: no field validation.'),
  );

  let chartInstance: ChartInstance | null = null;
  return {
    enter: () => { chartInstance = createChart(host, option); },
    step: (n) => chartInstance?.setSeriesVisible(Math.min(n, 3)),
    dispose: () => chartInstance?.dispose(),
  };
};
```

## Common authoring mistakes

| Mistake | Why it fails | Fix |
|---|---|---|
| Creating `[data-step]` elements in `enter()` | Steps are collected immediately after the factory returns; late DOM is never hidden or counted. | Build step markup in the factory. |
| Nesting a step inside another step | The parent stays `inert`; the child can never be reached or is double-hidden. | Use sibling step elements. |
| Putting presenter-only content in the slide | The audience sees it; notes must live in `SlideMeta.notes`. | Move it to notes. |
| Relying on a step to make the slide comprehensible | A skipped step must not break the argument. | Make the final state self-sufficient; test `Shift + →`. |
| `data-step` on a full-bleed canvas | Click-to-advance is blocked by the canvas and the canvas may be inert. | Decorative canvas gets `pointer-events: none`; interactive canvas gets `[data-interactive]` and controls. |
| Animating width/height/margin | Steps animate transform, clip-path, filter and opacity only; layout animation fights the fixed canvas. | Animate transform/clip/filter. |
| Assuming step numbers are indices | Hooks receive the visible-step count; the first fragment is 1. | Divide by the declared total, not `step - 1`. |
| More than 10 steps | HUD dots disappear above 10 (the count and presenter still work). | Split the slide or use `jumpStep` from the presenter. |

See [README.md](README.md) for the module map and
[presentation.md](presentation.md) for presenter-side step control.
