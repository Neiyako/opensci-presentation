# Motion Pattern Catalog — 25 Presentation Patterns

Motion is an argument about attention. Every pattern below must answer: what should the audience notice, and what should they ignore? If the answer is "nothing", cut it.

## Global timing tokens

| Token | Value | Use |
|---|---|---|
| `instant` | 80 ms | press feedback, state toggle |
| `fast` | 160 ms | micro-interactions, hover |
| `base` | 280 ms | content entrance, reveals |
| `slow` | 480 ms | page transitions, large surfaces |
| `cinematic` | 720–960 ms | chapter moments only |
| `stagger` | 60–90 ms | sibling reveal; never > 120 ms |
| `ease-out` | `cubic-bezier(.16,1,.3,1)` | entrances |
| `ease-in` | `cubic-bezier(.7,0,.84,0)` | exits |
| `ease-in-out` | `cubic-bezier(.65,0,.35,1)` | spatial moves |
| `spring` | `cubic-bezier(.34,1.56,.64,1)` | playful product UI only |

Rules: one primary motion per slide; at most two secondary. Never animate more than ~25 elements per reveal. Transform/opacity only; avoid layout-triggering properties. Under `prefers-reduced-motion: reduce`, replace movement with an 80 ms opacity swap and keep all content visible.

---

## 1. Layout Morph

- **Purpose**: preserve object identity while its shape/position changes (a card becomes a full slide).
- **Trigger**: user action that promotes an element; not for automatic page changes.
- **Timing**: 420–560 ms, `ease-in-out`; crossfade text at midpoint.
- **Implementation**: FLIP — record `getBoundingClientRect()`, apply inverse transform, animate to identity; or View Transitions API with `view-transition-name`.
- **Reduced motion**: instant swap with 80 ms fade.
- **Budget**: < 30 ms layout read, one composited layer per morphing element.
- **Misuse**: morphing unrelated shapes; morphing text without a fade; WebGL canvases.
- **Check**: no jump at start/end; text legible throughout; keyboard focus follows the element.

## 2. Shared-Element Transition

- **Purpose**: carry the audience across a page boundary by keeping one meaningful object continuous.
- **Trigger**: slide change where the same subject persists (product, specimen, diagram node).
- **Timing**: 500–700 ms; other content fades in only after 60% progress.
- **Implementation**: duplicate the element in both slides with identical `view-transition-name`; or animate a fixed overlay clone between measured rects.
- **Reduced motion**: cut directly, keep the element in its destination position.
- **Budget**: clone must be an image/SVG, not a live chart; no more than one shared element.
- **Misuse**: sharing decoration; two different photos labelled as the same object.
- **Check**: screen recording shows no double image; element lands exactly on destination.

## 3. Horizontal Push

- **Purpose**: forward narrative momentum; chapters moving in one direction.
- **Trigger**: next/prev slide in a linear section.
- **Timing**: 520 ms, `ease-in-out`; outgoing `translateX(-18%)`, incoming `100% → 0`.
- **Implementation**: two absolutely positioned layers; WAAPI transform; will-change during animation only.
- **Reduced motion**: 100 ms crossfade.
- **Budget**: 2 layers max; avoid box-shadow on moving layers.
- **Misuse**: using push for non-sequential jumps; pushing while content is still animating.
- **Check**: no horizontal scrollbar; the incoming layer is interactive only after completion.

## 4. Vertical Reveal

- **Purpose**: "descending" into detail, or a curtain lifting on a new idea.
- **Trigger**: section entry, big statement after a dense slide.
- **Timing**: 560 ms; incoming `translateY(12%)` + opacity; optionally clip from bottom.
- **Implementation**: WAAPI; combine a 40 px translate with a `clip-path: inset(100% 0 0 0)` reveal.
- **Reduced motion**: opacity only.
- **Budget**: one full-slide layer; no blur filters over large areas.
- **Misuse**: every slide entering from below; combined with long content stagger.
- **Check**: content does not shift layout after the reveal; focus is moved to the new slide.

## 5. Mask Wipe

- **Purpose**: reveal a comparison or a hidden layer with a deliberate, graphic gesture.
- **Trigger**: before/after, light/dark switch, image reveal.
- **Timing**: 450–650 ms, `ease-in-out`; wipe edge should be crisp, not blurred.
- **Implementation**: `clip-path: inset()` or `polygon()` animated by WAAPI; CSS `mask-image` only if GPU-safe.
- **Reduced motion**: instant swap with a 120 ms fade.
- **Budget**: clip-path on one layer; avoid animating huge SVG masks.
- **Misuse**: wipe as a default page transition; wipes on text blocks that must be read.
- **Check**: at 50% both sides remain understandable; no clipped focus outlines.

## 6. Parallax Depth Transition

- **Purpose**: create spatial hierarchy between background, subject, and text.
- **Trigger**: pointer movement or slide entry, subtle and continuous.
- **Timing**: 700–1200 ms on entry; pointer follow with 0.05–0.12 damping.
- **Implementation**: layered `translate3d` with different depth factors; rAF loop; never on scroll-jacking pages.
- **Reduced motion**: disable all parallax; static layers.
- **Budget**: ≤ 4 layers, ≤ 2 px movement per 100 px pointer travel; pause when hidden.
- **Misuse**: strong parallax on data slides; parallax on text.
- **Check**: no motion sickness at normal pointer speed; text stays sharp.

## 7. Cinematic Match Cut

- **Purpose**: a bold, rhythmic cut for a chapter turn or a reveal.
- **Trigger**: chapter boundary or a single key moment per deck.
- **Timing**: 0–80 ms black/white flash, then 600–800 ms settle; never more than twice per deck.
- **Implementation**: full-bleed overlay layer with opacity/scale; sound is optional and off by default.
- **Reduced motion**: instant cut.
- **Budget**: one full-screen overlay; no video unless preloaded.
- **Misuse**: every slide; flashing more than 3 times per second (seizure risk).
- **Check**: WCAG flash threshold respected; audience can still track position.

## 8. Spatial 3D Transition

- **Purpose**: communicate entering a space (architecture, model, map).
- **Trigger**: moving into a 3D or immersive slide.
- **Timing**: 700–900 ms; perspective 1200 px; incoming `rotateY(-8deg) translateZ(-80px)` → identity.
- **Implementation**: WAAPI on a wrapper with `perspective` on the parent; only if the next slide is genuinely spatial.
- **Reduced motion**: crossfade.
- **Budget**: one 3D layer; no blur; 60 fps target.
- **Misuse**: using 3D for ordinary text slides; combined with camera movement inside the slide.
- **Check**: no perspective distortion on body text; WebGL initializes before transition ends.

## 9. Staggered Type Reveal

- **Purpose**: pace a headline or a short list in reading order.
- **Trigger**: slide enter; once only.
- **Timing**: 280 ms per line; stagger 60–90 ms; total ≤ 700 ms.
- **Implementation**: split by semantic line (not per character); WAAPI `translateY(0.6em)` + opacity; CSS custom property index.
- **Reduced motion**: all text visible immediately.
- **Budget**: ≤ 8 lines; no per-character splitting for long Chinese text.
- **Misuse**: per-letter animation; staggering body paragraphs; re-running on every visit.
- **Check**: reading order matches DOM order; screen reader reads full text at once.

## 10. Counter Roll

- **Purpose**: make a single number feel like evidence arriving.
- **Trigger**: KPI slide enter, or value change from a slider.
- **Timing**: 600–900 ms; ease-out; digits should not blur.
- **Implementation**: rAF interpolation with `Intl.NumberFormat`; fixed width via `font-variant-numeric: tabular-nums`.
- **Reduced motion**: show final value immediately.
- **Budget**: ≤ 4 counters per slide; one rAF loop shared.
- **Misuse**: counters for fake precision; rolling values that change meaning; no unit.
- **Check**: final value exactly matches data; unit and source visible.

## 11. Chart Build-In

- **Purpose**: guide the eye from axes → data → annotation → conclusion.
- **Trigger**: chart slide enter or "play" control.
- **Timing**: axes 200 ms, series 500–800 ms, annotation 250 ms after series; total ≤ 1.4 s.
- **Implementation**: ECharts `animationDuration`/`animationDelay`; D3 transition; canvas clip reveal as fallback.
- **Reduced motion**: render final chart immediately.
- **Budget**: ≤ 2,000 points animated; downsample above that; no per-point JS.
- **Misuse**: animating every series simultaneously; re-animating on hover; hiding final data.
- **Check**: chart is readable at 1 s; axes/units never animate away; values unchanged.

## 12. Process Unfold

- **Purpose**: explain a sequence of steps without dumping a flowchart.
- **Trigger**: enter, or step control.
- **Timing**: 350 ms per step, 120 ms gap; connectors 200 ms after nodes.
- **Implementation**: state machine with `data-step`; animate node opacity/scale, then stroke-dashoffset for connectors.
- **Reduced motion**: show all steps, highlight current by contrast only.
- **Budget**: ≤ 7 steps visible; later steps can be offscreen but pre-rendered.
- **Misuse**: auto-advancing faster than reading speed; no step indicator.
- **Check**: each step has one idea; presenter can pause/step manually.

## 13. Architecture Connect

- **Purpose**: show system relationships being established.
- **Trigger**: enter or click on nodes.
- **Timing**: nodes 250 ms stagger 50 ms; edges 400 ms; labels 150 ms after edge.
- **Implementation**: SVG paths with `stroke-dasharray`/`stroke-dashoffset`; layout computed once; no layout animation.
- **Reduced motion**: final diagram.
- **Budget**: ≤ 40 nodes, ≤ 60 edges; simplify before animating.
- **Misuse**: animating a hairball; edges crossing labels; no hover state after build.
- **Check**: every edge has a semantic label or legend; click targets ≥ 24 px.

## 14. Image Crop Reveal

- **Purpose**: reveal a photograph as a composed editorial gesture, not a fade.
- **Trigger**: slide enter; once.
- **Timing**: 600–800 ms; clip-path inset from one edge; subtle 1.03 → 1 scale.
- **Implementation**: wrapper with `overflow:hidden`, image `clip-path` or `transform: scale`; preload image.
- **Reduced motion**: static image.
- **Budget**: one large image; decode before reveal; no filters.
- **Misuse**: revealing low-res images; crop hiding the subject; reveal + parallax + zoom together.
- **Check**: final crop has a clear focal point; no layout shift (width/height set).

## 15. Chapter Title Card

- **Purpose**: give the audience a breath and a mental map.
- **Trigger**: chapter start.
- **Timing**: 700–900 ms; title 400 ms, subtitle 250 ms delayed 120 ms; background may hold.
- **Implementation**: large type with mask reveal; chapter number as a graphic anchor; no body copy.
- **Reduced motion**: static card.
- **Budget**: ≤ 3 text elements; background image already cached.
- **Misuse**: a title card for every 2 slides; repeating the deck title.
- **Check**: chapter name matches navigation; title card does not contain new evidence.

## 16. Emphasis Pulse / Spotlight

- **Purpose**: direct attention to one element during explanation.
- **Trigger**: presenter action (key/click) or timed cue; never automatic on a loop.
- **Timing**: 240 ms in, hold, 240 ms out; dim others to 45% opacity.
- **Implementation**: overlay with `box-shadow: 0 0 0 9999px rgba(0,0,0,.45)` or per-element opacity class.
- **Reduced motion**: outline/contrast change only.
- **Budget**: one spotlight; no blur on dimmed text.
- **Misuse**: pulsing forever; multiple spotlights; dimming the only readable content.
- **Check**: spotlight can be dismissed; keyboard focus remains visible.

## 17. Path Draw (SVG line/axis)

- **Purpose**: make a route, timeline, or derivation feel constructed.
- **Trigger**: enter or step.
- **Timing**: 700–1200 ms for a long path, `ease-in-out`; markers appear at 85%.
- **Implementation**: `stroke-dasharray: var(--len); stroke-dashoffset: var(--len) → 0`; compute length with `getTotalLength()`.
- **Reduced motion**: final path.
- **Budget**: ≤ 3 paths; avoid re-computing length every frame.
- **Misuse**: drawing axes slowly (audience waits); paths that cross text.
- **Check**: path is semantically meaningful; direction arrow visible.

## 18. Data Morph

- **Purpose**: show the same data under two encodings or two scenarios.
- **Trigger**: toggle/scenario change.
- **Timing**: 500–700 ms per transition; keep axes fixed.
- **Implementation**: D3 join with keyed data; ECharts `setOption` with `universalTransition`; interpolate numeric values only.
- **Reduced motion**: instant switch with a 120 ms fade.
- **Budget**: ≤ 500 elements; no SVG filters.
- **Misuse**: morphing unrelated datasets; changing axis scale silently.
- **Check**: axis domains are explicit before/after; a caption names the scenario.

## 19. 3D Turntable

- **Purpose**: let the audience inspect a product/object from all sides.
- **Trigger**: drag, or a slow idle rotation (≤ 6°/s) that pauses on interaction.
- **Timing**: direct manipulation; inertia decay 0.92/frame.
- **Implementation**: Three.js `OrbitControls` with damping; limit polar angle for products; auto-rotate off in presenter mode.
- **Reduced motion**: static hero angle; manual drag still available.
- **Budget**: ≤ 150k triangles, ≤ 12 draw calls, DPR ≤ 2; pause when offscreen.
- **Misuse**: auto-spin during narration; camera clipping into the model.
- **Check**: model readable at rest; no jitter; controls discoverable.

## 20. 3D Exploded Assembly

- **Purpose**: explain how parts compose a system.
- **Trigger**: slider or step control; never automatic on loop.
- **Timing**: 600 ms per explode state, `ease-in-out`; stagger parts 20–40 ms.
- **Implementation**: precomputed per-part offset vectors; lerp positions; labels follow via projected coordinates.
- **Reduced motion**: show assembled + a numbered parts list.
- **Budget**: ≤ 30 parts; merge static geometry; no per-frame allocations.
- **Misuse**: exploding without labels; parts flying offscreen; reset jumps.
- **Check**: each part has a name/function; "reset" returns exactly to assembled state.

## 21. Camera Dolly

- **Purpose**: create a guided tour through a scene.
- **Trigger**: presenter-controlled play; one direction only.
- **Timing**: 2–6 s per move; ease-in-out; pause on any user input.
- **Implementation**: Three.js camera keyframes (position + target), Catmull-Rom for smoothness; disable controls during move.
- **Reduced motion**: jump cuts between key views.
- **Budget**: ≤ 5 keyframes; no motion blur; 60 fps.
- **Misuse**: dolly while text is being read; rapid direction changes.
- **Check**: final frame matches the next slide's starting view; Escape stops.

## 22. Assembly Build

- **Purpose**: show construction from parts to whole.
- **Trigger**: enter or step.
- **Timing**: 80–150 ms per part; total ≤ 2 s; connectors last.
- **Implementation**: animate transform/opacity per part; stagger from a logical order (bottom-up, input→output).
- **Reduced motion**: final assembly.
- **Budget**: ≤ 25 parts; instancing for repeats.
- **Misuse**: random order; parts appearing from nowhere without spatial logic.
- **Check**: order reflects the explanation; final state identical to static diagram.

## 23. Sticky Scrollytelling

- **Purpose**: let narrative text drive a persistent visual.
- **Trigger**: internal scroll container (explicit "explore" mode), not the deck navigation.
- **Timing**: scroll-linked with 0.1 lerp; step changes at 35/65% thresholds.
- **Implementation**: `position: sticky` visual + text steps; IntersectionObserver; CSS scroll-driven animations where supported, JS fallback.
- **Reduced motion**: render steps as a tabbed sequence.
- **Budget**: one sticky canvas; pause rendering when offscreen.
- **Misuse**: hijacking wheel during normal slide navigation; long scroll with no progress cue.
- **Check**: Esc exits explore mode; deck nav still works; progress indicator visible.

## 24. Pinned Section

- **Purpose**: hold a key visual while several claims accumulate around it.
- **Trigger**: enter; auto-advance only with a visible step control.
- **Timing**: step 1.2–2 s if auto; manual preferred.
- **Implementation**: grid with a sticky visual column and a text column that changes; or slide-local step state.
- **Reduced motion**: all claims visible at once.
- **Budget**: one visual; text steps lightweight.
- **Misuse**: pinning a static image for too long; no way to skip.
- **Check**: presenter can advance immediately; no content hidden from overview.

## 25. Progressive Disclosure

- **Purpose**: control cognitive load by revealing complexity in layers.
- **Trigger**: presenter step, click, or keyboard; never time-only.
- **Timing**: 200–280 ms per layer; no more than 4 layers per slide.
- **Implementation**: `data-layer` state machine; animate opacity/transform; disabled layers `hidden`/`aria-hidden`.
- **Reduced motion**: instant layer swap.
- **Budget**: all layers pre-rendered; no network fetch per step.
- **Misuse**: hiding the conclusion; requiring 8 clicks; no indication more exists.
- **Check**: a step indicator exists; back/forward works; final state is complete.

---

## Selection matrix

| Content job | First choice | Avoid |
|---|---|---|
| Linear story | horizontal push (3) | morph on every slide |
| Chapter turn | title card (15) + match cut (7) | spatial 3D |
| System explanation | architecture connect (13) + progressive disclosure (25) | parallax |
| Data evidence | chart build-in (11) + emphasis (16) | counter roll on every stat |
| Product reveal | shared element (2) + image crop (14) | mask wipe on text |
| Physical object | turntable (19) + explode (20) | camera dolly + orbit simultaneously |
| Method/process | process unfold (12) + path draw (17) | assembly build for abstract steps |

## Deck-level audit

1. Count distinct transition families. If > 4, reduce.
2. Check any two consecutive slides with the same entrance + layout; one must change.
3. Total entrance time per slide ≤ 1.4 s; chapter cards ≤ 2.0 s.
4. Every animation has a presenter override (skip/pause) or is < 300 ms.
5. Record a 20 s screen capture; if motion competes with reading, cut it.
