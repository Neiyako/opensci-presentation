# Motion Design Engine — V5

The Motion Engine turns a fixed 16:9 deck or a scrolling report into a system
that keeps moving without losing the reading layer. One clock, one pointer
source, one quality tier and one pause model drive every animated surface.

Source: `engine/src/motion/`. Public exports: `engine/src/index.ts`.
Runnable component gallery: `gallery.html` (15 live demos, no video/GIF).

## Gallery demos

Each card mounts a real engine component, exposes PLAY / PAUSE / RESET, live
parameters and an implementation note (`src/gallery/demos/*.ts`).

| # | Demo | Component |
|---|---|---|
| 1 | Ambient Particle Field | `createParticles` ambient |
| 2 | Interactive Particle Field | `createParticles` interactive + shared pointer |
| 3 | Flow Field | `createParticles` flow with trails |
| 4 | Network Particles | `createParticles` network + signals (SIMULATED) |
| 5 | Morphing Particles | `createParticles` morph (sphere/ring/grid/wave/text) |
| 6 | Animated SVG Lines | `drawPaths` |
| 7 | Flowing Curves | `flowingPath` pulse |
| 8 | Dynamic Grid | `geometricLines` grid |
| 9 | Radar Scan | `geometricLines` radar (SIMULATED) |
| 10 | Fluid Background | `ambientBackground` fluid/aurora/mesh |
| 11 | 3D Connection Network | `connectionNetwork3D` (SIMULATED) |
| 12 | Kinetic Typography | `kineticText` word segmentation |
| 13 | Scroll-driven Timeline | `createScrollMotion` |
| 14 | Particle Dissolve Transition | `playCinematicTransition` |
| 15 | 3D Camera Transition | `flowCurves` + eased camera |

The gallery reuses one `MotionOrchestrator`, mounts only cards in view and
re-mounts every demo when the tier changes, so LITE/REDUCED can be inspected
component by component.

## Five motion layers

| Layer | Owns | Code |
|---|---|---|
| 1 Ambient | continuous low-frequency background: fluid, blobs, grid, waves, nebula, lightfield, noise, aurora, mesh | `motion/background.ts` |
| 2 Geometric | particles, flow fields, networks, radar sweeps, drawn SVG paths, 3D curves | `motion/particles.ts`, `motion/lines.ts`, `motion/three-lines.ts` |
| 3 Content | kinetic type, numbers, chart growth, scroll timelines | `motion/kinetic.ts`, `motion/scroll.ts`, `charts.ts` |
| 4 Spatial | Three.js scenes, camera movement, pointer parallax | `scenes.ts`, `three.ts`, `motion/three-lines.ts` |
| 5 Interaction | pointer parallax, ripples, magnets, drag, page transitions | `motion/interaction.ts`, `motion/cinematic.ts` |

A slide should have at most one obvious **Primary** surface. Secondary and
ambient motion serve the argument; interaction motion only responds to input.
The five categories above are a design taxonomy; the scheduler collapses content
and spatial motion into four runtime priorities (`primary`, `secondary`,
`ambient`, `interaction`) and runs them in that order.

## Runtime contract

`Deck` and `Gallery` each own one `MotionOrchestrator` (implements
`MotionRuntime`):

```ts
motion.add(id, (state) => { ... }, { layer: 'primary', ignorePause: false });
motion.acquirePause('navigation');  // named reasons; no owner can resume another
motion.releasePause('navigation');
motion.setEnabled(false);           // global switch, persisted by the deck
motion.setTier('balanced');
motion.stats();                     // fps, active/total, per-layer counts
```

Inside a slide, use `ctx.motion` (never a new `requestAnimationFrame` loop).
`state` carries clamped `dt`, scaled `elapsed`, `reduced`, `tier` and the
shared pointer. The orchestrator stops when the document is hidden or when
every ticker is paused; a transition overlay may opt into `ignorePause`.

### Quality tiers

| Tier | Particles | DPR | Ambient | WebGL | Links | Glow |
|---|---|---|---|---|---|---|
| `high` | 1.0× | ≤2 | on | on | 1.0 | on |
| `balanced` | 0.55× | ≤1.5 | on | on | 0.65 | off |
| `lite` | 0.3× | 1 | off | off (static fallback) | 0 (nodes only) | off |

Detection: `prefers-reduced-motion` → `lite`; `?motion=lite|balanced|high`
or `?tier=` override; persisted tier in `localStorage`; Data Saver / low core
count → `lite`; coarse pointer or narrow viewport → `balanced`.
`prefers-reduced-motion` also renders static frames for every component, keeps
the last good frame, and never registers a ticker.

## Particle Engine

`createParticles(host, motion, config)` — Canvas 2D, auto DPR/size/teardown.

Modes: `ambient`, `flow`, `network`, `morph`, `interactive`, `scientific`.
Config: count, size, opacity, palette, speed, direction, noise, trails,
lifetime, linkDistance, linkOpacity, interaction radius/strength, morph target,
seed. `setConfig`, `setMode`, `burst`, `reset`, `play`, `pause`, `dispose`.

- `flow` uses `flowAngle` from value noise each frame and samples real trails.
- `network` uses a spatial hash grid; links fade with distance; signal dots
  travel along a subset of edges.
- `morph` samples sphere / ring / grid / wave / text (offscreen canvas) / custom
  point arrays and eases between targets; no teleporting.
- `scientific` renders caller-supplied points/vectors and a radar sweep; when
  no data is supplied it generates a synthetic field and shows
  `SIMULATED / 演示模拟`. Never present synthetic data as live.
- `interactive` adds repel / attract / orbit forces and click bursts.

## Animated Line Engine

| API | Use |
|---|---|
| `drawPaths(paths, motion, opts)` | SVG stroke growth, stagger, loop, replay |
| `flowingPath(path, motion, opts)` | dash flow + travelling pulse on an SVG path |
| `networkLines(host, motion, opts)` | node graph, distance-faded links, signals, setEdges |
| `geometricLines(host, motion, opts)` | radar / grid / rings / scan / axes |
| `flowCurves(ctx, host, opts)` | 3D tube curves with a shader flow band |
| `connectionNetwork3D(ctx, host, opts)` | 3D node/edge network with signals |

`drawPaths` measures path length once and animates `stroke-dashoffset`;
`reset()` completes the draw, `replay()` starts it again. All handles pause
with the orchestration clock.

## Ambient backgrounds

`mountAmbient(host, motion, opts)` inserts `div.motion-ambient` as the first
child, behind content (`z-index: 0`), with CSS-token palette. `Deck` mounts one
per slide from `SlideMeta.ambient` and disposes it with the layer. Modes:
`fluid`, `blobs`, `grid`, `waves`, `nebula`, `lightfield`, `noise`, `aurora`,
`mesh`. They are deliberately low-frequency; expensive modes fall back to a
static gradient on `lite`.

## Kinetic typography

`kineticText(el, motion, opts)` preserves the original HTML and text, splits by
`Intl.Segmenter('zh', { granularity: 'word' })` for CJK (whitespace words for
Latin), and animates only transform / opacity / filter / clip-path so layout
does not jump. Variants: `rise`, `blur`, `wave`, `mask`. `replay`, `setText`,
`play`, `pause`, `reset`, `dispose`. The host gets a clean `aria-label` and the
generated spans are `aria-hidden`.

## Scroll motion

`createScrollMotion(motion)` provides `add` (parallax / translate / scale /
rotate / opacity with start/end progress), `timeline` (keyframed callbacks),
`reveal` (IntersectionObserver + one-shot WAAPI), `pin` (sticky track) and a
document progress getter. The ticker sleeps when nothing is dirty and honours
reduced motion. Used by `examples/editorial/` and the scroll-timeline demo.

## Cinematic transitions

Deck transitions: `fade`, `crossfade`, `push-left`, `push-up`, `mask`, `zoom`,
`blur`, `spatial`, `depth`, and the overlay set `curtain`, `dissolve`, `lines`,
`wipe`.

`playCinematicTransition({ host, name, motion })` returns
`{ done, skip, dispose }`. Overlay tickers use `ignorePause` so they survive the
deck's navigation pause. Pressing Next during a transition calls
`deck.skipTransition()` and queues the navigation; repeated presses drain in
order. Reduced motion or the global off switch resolves immediately.

## Interaction

`pointerParallax`, `clickRipple`, `hoverMagnet`, `dragFeedback` read the shared
pointer and clean up their own listeners/ripples. The runtime owns one shared
pointer tracker (a small fixed set of window listeners); components do not add
their own pointer streams. `clickRipple` adds a scoped pointerdown listener per
host so clicks can be mapped to that surface.

## Verification

With the dev server running (`npm run dev`):

```bash
node scripts/motion-baseline.mjs --tag after   # screenshots + coarse FPS
node scripts/motion-audit.mjs                  # verdicts, FPS, tier, reduced, memory
```

`scripts/motion-audit.mjs` writes `qa/motion/metrics.json` and
`qa/motion/REPORT.md`. It checks: live frame change per target slide, rapid
navigation, switch latency, JS heap growth over repeated cycles, orphaned 3D
canvases, reduced-motion stillness, lite and balanced tiers, the global switch,
hidden-tab pause, the one-primary-per-slide rule, and the 15-demo gallery
(including pause/resume, parameters and SIMULATED labels).

## Known limits (must stay declared)

- Morph targets are generative (sphere/ring/grid/wave/text/custom points); there
  is no glTF/OBJ point-cloud loader.
- Scientific particle data is caller-supplied; the built-in field is synthetic
  and labelled.
- The dissolve transition uses generated particles, not a screenshot of the
  outgoing slide.
- Scroll pinning is CSS-sticky based; it does not hijack native scrolling.
- The 3D camera demo eases `setProgress`; it is not a free camera-path editor.
- At `lite` the deck skips Three.js scenes (static fallback); under reduced
  motion a scene still renders one static frame with no registered ticker.
- The morph demo needs a larger particle count to fill the text mask; at `lite`
  the text target is only partially populated and the cycle stays on the
  chosen shape.
- FPS numbers from headless Chromium may use software rendering (SwiftShader).
