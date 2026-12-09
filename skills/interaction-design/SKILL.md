---
name: interaction-design
description: Designs meaningful presentation interactions (filters, node explorers, sliders, step demos, pricing toggles, 3D controls) with visible affordances, state, keyboard access, and a non-interactive fallback. Use when a slide should let the audience explore rather than watch. Triggers: "交互", "可以让观众点吗", "interactive slide", "filter", "slider", "demo", "graph explorer", "state". Not for animation timing (use motion-design) or for the runtime lifecycle (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Interaction Design

## Role

Make the audience's action reveal something the static slide cannot. An interaction is justified only if the audience learns by changing state.

## Interaction patterns

- **Node explore**: click a node to highlight relations and show a detail panel.
- **Filter**: hide categories and watch the structure change; show the count.
- **Step demo**: advance through stages; keep earlier stages visible as context.
- **Slider**: change one parameter and see the effect; show the value and the consequence.
- **Toggle**: switch between two interpretations (before/after, monthly/annual).
- **Comparison**: hover or click a point to compare with a baseline.
- **Assembly**: explode/assemble a 3D model; labels remain clickable.
- **Route**: play/pause a path or process; show progress.
- **Search**: narrow a large set; always show the result count and an empty state.
- **Drag**: only when spatial arrangement is the point; provide keyboard alternatives.

## State rules

Every interactive slide needs:

- **Affordance**: a visible control, cursor, label, or instruction ("click a node").
- **Default state**: a meaningful selection, not an empty canvas.
- **Selected state**: persistent, high-contrast, with `aria-pressed` or `aria-selected`.
- **Related state**: what is highlighted, dimmed, or hidden as a consequence.
- **Feedback**: immediate, within 100 ms for pointer actions.
- **Recovery**: reset, clear filter, or return to the default.
- **Empty state**: a message when a filter/search yields nothing.
- **Fallback**: a static or reduced-motion state that still communicates the point.

## Keyboard and accessibility

- Use real `<button>` elements for clickable nodes and chips.
- Tabs and toggles use `aria-pressed` or `role="tab"` with `aria-selected`.
- Focus is visible; do not remove the outline without a replacement.
- Arrow keys may move within a graph or step list; Escape closes overlays.
- Do not make a click target smaller than 28×28 px on the logical canvas.
- Announce dynamic detail changes with `aria-live="polite"` where appropriate.

## Workflow

1. Write the learning outcome: what changes in the audience's model after the interaction.
2. Choose the smallest pattern that produces that change.
3. Define the default, selected, related, empty, and reduced-motion states.
4. Build the static state first; verify hierarchy and readability.
5. Add interaction; keep the layout stable when state changes.
6. Test with mouse, keyboard, and reduced motion.
7. Test the edge cases: empty filter, selecting a hidden relation, rapid clicking, leaving mid-animation.

## Decision rules

- If the interaction only adds delight, cut it.
- If the audience cannot discover it, add a visible instruction.
- If the interaction changes the layout unpredictably, reserve space for the largest state.
- Do not hide the main claim behind an interaction; the slide must work when nobody clicks.
- Do not use hover for essential information; touch users cannot hover.
- Do not use a slider without showing the numeric value and the resulting metric.
- Do not let a filter leave a relationship pointing to a hidden node without a recovery path.
- Do not use a 3D control without a reset and a static fallback.

## QA checklist

- Default state is meaningful.
- Selected state is visible without color alone.
- Keyboard reaches every control in a logical order.
- Focus ring is visible on dark and light fields.
- `aria-pressed` / `aria-selected` is correct after each click.
- Empty state exists and is readable.
- Reset works.
- Reduced motion still shows the final state.
- No console errors after repeated interactions.
- Layout does not shift when detail text changes length.

## Output

```
OUTCOME: what the interaction teaches
PATTERN: ...
AFFORDANCE: ...
STATES: default / selected / related / empty / reduced-motion
KEYBOARD: ...
FALLBACK: ...
QA: ...
```

## Anti-patterns

- A clickable-looking element that does nothing.
- A graph where every node looks the same and selection is invisible.
- A filter that leaves an empty canvas with no message.
- A slider that changes a value but not the explanation.
- An interaction that hides the only copy of the claim.
- A 3D model that cannot be reset.

## ACQAS compliance

Every visible control needs an assertion in `qa/acqas/<work>/interactions.json`: selector, action, expected state, observed state, pass/fail. A control that cannot be activated, or whose activation changes neither state nor pixels, is a dead control and blocks release. Controls inside pending fragments are tested after `finishSteps()`; the difficulty of clicking a moving 3D label is not an excuse for leaving it untested.
