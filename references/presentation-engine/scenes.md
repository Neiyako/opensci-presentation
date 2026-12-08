# Three.js Scene Library

`engine/src/scenes.ts` provides six mounted scenes and a shared scene host. They
are content instruments, not atmosphere generators. The stage, renderer, resize,
RAF, DPR and disposal plumbing lives in `engine/src/three.ts`.

```ts
import {
  particleField, shaderBackground, wireObject,
  dataSculpture, dotSphere, networkField,
} from '../../engine/src';
import type { SceneHandle } from '../../engine/src';
```

## Scene handle

Every scene returns the same handle:

```ts
interface SceneHandle {
  el: HTMLElement;                 // host element, data-interactive
  canvas: HTMLCanvasElement | null; // null in fallback mode
  stage: Stage | null;             // null in fallback mode
  fallback: HTMLElement | null;    // CSS field in fallback mode
  setProgress(0..1): void;         // content state, eased
  setActive(active): void;         // pause/resume the RAF loop
  dispose(): void;                 // GPU + DOM + listeners
}
```

`sceneHost` creates `<div class="scene" data-interactive role="img"
aria-label="…">` with a canvas and a CSS fallback. If WebGL is unavailable or
`createStage` throws, the canvas is removed, `data-mode="fallback"` is set, and
the CSS field remains. The fallback is decorative: put the claim in a caption,
table or nearby text, not in the gradient.

## Common options

| Option | Default | Effect |
|---|---|---|
| `palette` | engine default (teal/ochre/cream) | First color drives the CSS fallback; series use the rest |
| `count` | scene-specific; lower on `quality: 'low'` where the scene uses points | Particle/dot density |
| `speed` | `1` | Rotation/animation multiplier |
| `parallax` | on for desktop, off for reduced motion | Pointer-driven camera offset |
| `className` | — | Extra class on the host |
| `ariaLabel` | `动态三维场景` | Accessible name of the scene host |

`ctx.quality` is `'low'` when reduced motion is on, `saveData` is set, or the
device reports ≤ 4 logical cores / ≤ 4 GB memory. Low quality reduces DPR and
particle counts; it does not change the scene's meaning.

## The scenes

### `particleField(ctx, host, { shape, ... })`

Particle cloud in `helix` (default), `sphere` or `torus`. 2200 points high /
900 low, 40% fewer under reduced motion. `setProgress` rotates the cloud and
advances the camera's parallax target. Use for a population, a field or a
trajectory where individual points are data. Do not use it when the point
positions are arbitrary.

### `shaderBackground(ctx, host, options)`

Full-bleed fBm curtain shader with three palette colors and a grain term.
`setProgress` shifts the curtain mix. The plane is fitted to the camera and kept
in sync with a `ResizeObserver`. Reduced motion renders one static frame. Use as
a field behind a claim, never as the claim. Keep text on a scrim.

### `wireObject(ctx, host, { geometry, ... })`

Nested wireframe `knot` (default), `icosa` or `torus`. `setProgress` scales the
object and dollies the camera. Use for an object whose topology is the point
(a knot, a shell, a lattice). A rotating wireframe with no named object is a
defect.

### `dataSculpture(ctx, host, { values, palette, ... })`

Instanced bars arranged in a ring; bar height is `abs(value) / max(values)`.
`setProgress` grows the bars from zero to their data heights. This is the only
scene in the library whose geometry is data. `values` is required; an empty array
renders one bar. Use it when the shape of the distribution is the argument and
a 2D chart would lose the spatial comparison. If a bar chart answers the
question, use a chart. `labels` is reserved in the option type but is not
rendered by the library; label the values in the surrounding layout.

### `dotSphere(ctx, host, { highlights, count, ... })`

Fibonacci-sphere point cloud (3200 high / 1400 low) with optional
`{ lat, lon }` markers. `setProgress` dollies and pans the camera. Use for a
global distribution or a spherical sampling design. Do not use it for a flat map
or a network.

### `networkField(ctx, host, { nodes, edges, ... })`

Points at `{ id, x, y, z }` plus `{ from, to }` line segments. `setProgress`
grows point size and edge opacity. Use for a real system graph (subsystems,
citations, dependencies) with coordinates you have laid out. Do not feed it a
random graph and call it a network.

## Mounting

Create the scene in `enter` (the layer is already in the DOM, so layout can be
measured), pause it in `leave`, and dispose it in `dispose`:

```ts
factory: (ctx) => {
  const host = h('div', { class: 'my-scene-host' });
  ctx.root.append(host);
  let scene: SceneHandle | null = null;

  return {
    enter: () => {
      scene = dataSculpture(ctx, host, {
        values: SITE_ABUNDANCE,
        palette: ['#e64b35', '#332288', '#e69f00'],
        ariaLabel: 'Site abundance, four stations',
      });
      if (ctx.reducedMotion) scene.setProgress(1);
    },
    step: (n) => scene?.setProgress(n / 3),
    leave: () => scene?.setActive(false),
    dispose: () => scene?.dispose(),
  };
};
```

If the slide is not step-driven, call `setProgress(1)` on entry and let the scene
idle. If the slide prints, the print pass runs with `quality: 'low'` and
`reducedMotion: true`; the scene renders one static frame or falls back.

## The content-purpose test

Every scene must answer a named question. Write the answer in the slide notes or
build notes before writing the scene code.

Checklist — a scene ships only if all are true:

1. **Question**: one sentence names what the scene makes visible ("which station
   carries the highest abundance", "where the inspection robot's subsystems
   connect").
2. **Mapping**: geometry, values, colors or highlights correspond to content
   fields, not decoration. `dataSculpture` heights are measured values;
   `networkField` edges are real connections; `dotSphere` highlights are real
   sites.
3. **Progress**: `setProgress` changes the argument (grow the bars, reveal the
   network, move to the region of interest), not just the spin rate.
4. **Still legible**: a paused frame plus the caption still communicates
   something. A screenshot of the scene must be usable in the PDF.
5. **Fallback**: with WebGL off, the claim survives in text/2D; the CSS field is
   not asked to carry it.
6. **Disposal**: leaving the slide stops the loop and releases geometry,
   materials and textures; `renderer.info.memory` stays flat across two passes.
7. **Cost**: the scene fits the budgets in [performance.md](performance.md) and
   is the only WebGL scene on the slide.

If any answer is "no", use a chart, diagram or static plate. A 3D object that only
rotates fails the test even if it looks good.

## Performance and disposal

- One stage per slide, one scene per stage. Do not stack multiple WebGL canvases
  on one slide; compose in one scene or use 2D.
- `setActive(false)` stops the RAF loop; scenes also stop on `document.hidden`
  and resume when visible.
- `dispose()` is wired through the handle. It traverses the object graph and
  disposes geometries, materials and textures, then stops/disposes the stage.
  Call it from the slide's `dispose` hook; `ctx.signal` aborts pointer/resize
  listeners.
- Reduced motion renders a static frame (or lowers density); it never starts a
  continuous loop.
- DPR is capped at 2 high / 1 low; particle counts drop on low quality. Do not
  override these caps without a measured reason.

See [`../3d/catalog.md`](../3d/catalog.md) for scene-pattern selection and
[`../visual-engine/background-systems.md`](../visual-engine/background-systems.md)
for the field behind the scene.
