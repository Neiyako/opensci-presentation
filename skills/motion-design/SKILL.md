---
name: motion-design
description: Designs purposeful motion for presentations: slide transitions, reveal choreography, data animation, 3D camera moves, and reduced-motion fallbacks. Use when the static hierarchy works and motion must express a change in the argument. Triggers: "动效", "转场", "motion", "animation", "reveal", "沉浸式", "过度动画", "prefers-reduced-motion". Not for interaction state design (use interaction-design) or for 3D scene construction (use three-dimensional).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Motion Design

## Role

Use motion to show change: a causal step, a scale shift, a before/after, a hidden structure, a spatial relation. If the motion does not change what the audience understands, remove it.

## Motion grammar

Choose one transition family and one reveal grammar per deck.

### Transition families

- **Cut**: instant; good for hard claims and chapter breaks.
- **Fade**: soft; use sparingly, not on every slide.
- **Push**: spatial; good for progression through a system.
- **Mask**: reveal through a shape or field; good for editorial acts.
- **Zoom**: scale change; good for entering a detail or a product.
- **Blur**: focus shift; good for a reveal or a memory.
- **Spatial**: 3D-like translate/scale; good for maps, graphs, and architecture.

### Reveal grammar

- **Sequence**: one element at a time, 60–90 ms stagger; use for a short causal chain.
- **Group**: a small cluster appears together; use for evidence sets.
- **Draw**: SVG line/path draws; use for routes, timelines, and relations.
- **Count**: number counts up; use only when the number's magnitude is the point.
- **Morph**: one state becomes another; use for before/after.
- **Camera**: 3D camera moves; use to establish scale or enter a component.

## Timing

- UI feedback: 120–180 ms.
- Reveal: 320–520 ms.
- Transition: 480–720 ms.
- 3D camera: 700–1200 ms; never force a long camera move before the audience can read.
- Stagger: 60–90 ms; more than 120 ms feels broken.
- Use one easing family: `cubic-bezier(.22,.61,.36,1)` for entrances, `cubic-bezier(.65,0,.35,1)` for transitions.

## Workflow

1. Write the change the motion must express.
2. Choose the transition and reveal grammar.
3. Mark the focal element; everything else should be still or secondary.
4. Choreograph only the elements that carry the change.
5. Define the reduced-motion path: instant final state, no camera move, no counting, static chart.
6. Test in the browser at the target resolution; check for layout shift and text reflow.
7. Remove any motion that repeats without new meaning.

## Decision rules

- Do not animate every element on entry. A deck where everything fades up is a template.
- Do not use motion to hide missing content.
- Do not auto-play a long 3D camera move on a dense slide.
- Do not animate text letter-by-letter for body copy; it harms readability.
- Do not use parallax on text-heavy slides.
- Respect `prefers-reduced-motion`; provide the final state immediately.
- Data animation must preserve the chart's scale and labels; do not animate axes in a way that misleads.
- A transition must not make the audience wait to read.

## Interaction feedback

- Hover: 120 ms, small change.
- Press: 80–120 ms, visible state.
- Selection: immediate; persistent state must be obvious.
- Loading: only if the operation exceeds 300 ms.
- Error: immediate, specific, and recoverable.

## Output

```
CHANGE: what the motion expresses
TRANSITION: family + duration
REVEAL: grammar + stagger + targets
CAMERA: none | move + duration + target
REDUCED MOTION: final-state behavior
QA: layout shift / reflow / timing notes
```

## Anti-patterns

- Every element fades up with the same delay.
- A 3D camera spin on every slide.
- Text that animates while the audience is still reading.
- Motion that continues after the slide has left the viewport.
- No reduced-motion branch.
- Animating a chart's y-axis from zero in a way that changes the apparent conclusion.

## ACQAS compliance

A motion claim requires `qa/motion/<work>.json` from `scripts/acqas-motion.mjs`: idle, step and interaction pixel deltas above threshold, pause/resume, hidden-tab pause, reduced-motion static frames, teardown, and at most one primary ticker per slide. Declaring a ticker or writing an animation is not evidence that anything moved. The critic must state each motion's one-line purpose.
