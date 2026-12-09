---
name: frontend-engineering
description: Builds the presentation runtime as a real frontend: fixed-canvas scaling, slide lifecycle, transitions, resource disposal, navigation, offline static build, performance budgets, and safe DOM patterns. Use when implementing or debugging the deck runtime. Triggers: "deck runtime", "幻灯片引擎", "slide lifecycle", "dispose", "offline", "Vite build", "performance", "TypeScript errors". Not for visual composition (use layout-engine) or browser QA (use visual-qa).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Frontend Engineering

## Role

Make the deck reliable. Visual ambition is irrelevant if the runtime leaks, the canvas clips, the build fails, or the deck dies offline.

## Architecture

```
index.html
  └─ main.ts
      ├─ design-system CSS (fonts, tokens, materials)
      ├─ deck.css (deck-specific art direction)
      └─ mountDeck(deckOptions)
            ├─ Deck runtime (navigation, hash, overview, notes, presenter)
            ├─ Slide factory (DOM + lifecycle)
            └─ Charts / Three.js / observers disposed on leave
```

## Fixed canvas

- Canvas: 1600×900 logical pixels.
- Scale: `transform: scale(var(--deck-scale))`, origin top-left.
- Letterbox outside the canvas; HUD outside the scaled canvas.
- Recompute scale on resize and orientation change.
- Never use responsive breakpoints to reflow the slide content itself.
- `?print=1` switches to a print layout; it is not the interactive canvas screenshotted.

## Slide lifecycle

Each slide factory may return:

```ts
{
  enter?(): void | Promise<void>;
  leave?(): void | Promise<void>;
  resize?(size: { width: number; height: number }): void;
  dispose?(): void;
}
```

Rules:

- `enter` starts timers, RAF loops, observers, charts, and 3D scenes.
- `leave` stops RAF, pauses video, hides the presenter state, and stops audio.
- `dispose` releases charts, renderers, geometries, materials, textures, observers, and event listeners.
- Use `ctx.signal` for all long-lived listeners; abort on leave.
- Do not leave a RAF loop running after the slide leaves.
- Do not recreate expensive resources on every navigation if they can be cached safely; but never keep a disposed renderer.

## DOM patterns

- Build DOM with a small `h()` helper or template strings with escaping; never interpolate untrusted HTML.
- Prefer semantic elements: `<button>`, `<table>`, `<figure>`, `<blockquote>`, `<nav>`.
- Use `aria-pressed` for toggles, `aria-live` for dynamic detail.
- Keep text selectable; do not block pointer events on content.
- Use `pointer-events: none` only on decorative layers.
- Avoid inline event handler strings; attach listeners in code.
- For SVG, use `document.createElementNS` via a helper; do not create SVG with HTML `innerHTML`.

## Charts

- Import only the ECharts modules used.
- Create one chart instance per chart container.
- Call `resize()` on container resize.
- Dispose on slide leave or deck teardown.
- Use CSS variables read via `getComputedStyle` for theme-consistent tokens.
- Do not animate axes in a misleading direction.
- Provide an accessible label and a text summary for each chart.

## Three.js

- One renderer per canvas; dispose on leave.
- Limit pixel ratio to 2, or 1 in low-quality mode.
- Reuse geometries/materials where possible; dispose everything created per scene.
- Use `CSS2DRenderer` only when labels need DOM interaction.
- Provide a WebGL availability check and a static fallback.
- Stop the render loop when the slide is not visible.

## Performance budgets

- Initial JS for a deck entry: keep under ~250 KB gzip where possible; lazy-load 3D and heavy charts if needed.
- First meaningful slide: under 2.5 s on a warm local server; under 4 s on a mid-range laptop.
- No long task over 200 ms during navigation.
- 60 fps for transitions; 30 fps acceptable for a dense 3D scene on low quality.
- Images: prefer WebP/AVIF; inline only small assets; preload the display fonts used above the fold.

## Offline

- Build with `base: './'`.
- Serve from a static file server; no API dependency for core content.
- Fonts and assets are local, not CDN.
- Test with the network disabled after first load.
- Provide a fallback for WebGL and for missing fonts.
- Do not require a backend for speaker notes, overview, or navigation.

## Build and checks

- `tsc --noEmit` must pass.
- `vite build` must pass.
- Run the built artifact through the same browser QA as the dev server.
- Check console errors, 404s, mixed content, and large asset warnings.
- Keep `dist/` reproducible; do not commit build output unless the release requires it.

## Decision rules

- If a feature breaks the fixed canvas, redesign the feature, not the canvas.
- If an animation causes layout shift, animate transform/opacity only.
- If a chart is not readable at the final scale, cut data or change the chart type.
- If 3D does not add spatial understanding, use a 2D diagram.
- If the deck needs a network call to work, it is not offline-capable.
- If a slide throws, isolate it: the deck should show an error state and remain navigable.

## Output

```
RUNTIME: entry + modules
CANVAS: scale strategy
LIFECYCLE: enter/leave/dispose coverage
RESOURCES: charts / 3D / observers
OFFLINE: build + verification
PERF: measured notes
FAILURES: none / list
```

## Anti-patterns

- RAF loops that keep running after leaving a slide.
- Charts recreated without disposal.
- `innerHTML` with untrusted content.
- A responsive reflow that breaks the 1600×900 composition.
- CDN fonts in an offline deck.
- A 3D scene that blocks the first slide from appearing.

## ACQAS compliance

Runtime claims need recorded evidence: zero console/page errors, zero failed local requests, offline build behavior, ready/switch budgets and memory from `perf-audit.mjs`. Evidence older than the newest source change is stale and cannot support `VERIFIED`. Source review, a type check, or a successful build is never a substitute for a browser run.
