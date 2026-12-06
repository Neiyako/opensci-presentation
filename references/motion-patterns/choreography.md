# Motion Choreography System

Choreography is scheduling, not decoration. This document defines how OpenSci decks allocate time, attention, and interruptibility.

## 1. Time budget per slide

| Slide type | Entrance budget | Notes |
|---|---:|---|
| Chapter divider | 1.6–2.2 s | one graphic gesture; no data |
| Statement / hero | 0.8–1.2 s | type only |
| Data slide | 1.2–1.6 s | axes → series → annotation |
| Diagram slide | 1.2–2.0 s | nodes → edges → labels |
| 3D slide | 1.0–1.8 s | model ready before transition completes |
| Dense evidence | 0.8–1.2 s | prioritize reading; minimal motion |

Rule: if the audience starts reading before the entrance finishes, the entrance is too long.

## 2. Sequencing grammar

1. **Anchor first** — the largest, most meaningful element appears first (headline, model, map, chart frame).
2. **Context second** — axes, labels, captions.
3. **Evidence third** — series, nodes, annotations.
4. **Conclusion last** — the one-sentence takeaway, emphasized with contrast, not motion.

Never animate a conclusion and its evidence simultaneously; the eye cannot rank them.

## 3. Stagger rules

- Siblings: 60–90 ms; cap total stagger at 420 ms (max 7 visible siblings).
- Grids: stagger by row (80 ms per row), not by cell; avoid a "domino" effect.
- Charts: series delay 120–200 ms apart; cap at 4 series.
- Type: stagger by semantic line, 70 ms; never per glyph.
- 3D parts: 20–40 ms; order by assembly logic.

## 4. Easing and duration

- Entrances: `ease-out` (`cubic-bezier(.16,1,.3,1)`), 240–480 ms.
- Exits: `ease-in`, 160–280 ms; exits are always faster than entrances.
- Spatial moves: `ease-in-out`, 480–720 ms.
- Continuous/looping: avoid; if needed, 8–20 s period, amplitude < 4 px.
- Springs: only for direct-manipulation UI feedback, never for page transitions.

## 5. Interruption and cleanup

- Every animation must be cancellable; store `Animation` objects and call `.cancel()` on slide leave.
- A slide change during an entrance must not queue the old entrance. The outgoing slide is frozen or allowed to finish its exit only.
- rAF loops must check `document.hidden` and slide visibility; pause charts/3D when offscreen.
- Three.js: cancel frame loop, dispose geometries/materials/textures, remove listeners, lose context on leave.
- ECharts: `dispose()` on leave; resize via `ResizeObserver` tied to slide lifecycle.
- Timers: one deck clock; no `setInterval` per slide.
- Popups/tooltips: close on slide change; restore focus.

## 6. Presenter control

- `S` toggles notes; `P` opens presenter window; `G` overview; `F` fullscreen; `?` shortcuts.
- Space/→ advances; if a slide is mid-entrance, the first press completes the entrance instantly (skip), the second advances. This prevents "clicking through" half-rendered slides.
- Autoplay is off by default. If enabled, it must show a countdown and pause on interaction.
- Any user input pauses 3D auto-rotation and camera dollies.

## 7. Reduced motion

When `prefers-reduced-motion: reduce`:

- All transforms collapse to opacity swaps of ≤ 100 ms, or instant.
- Counters show final values; chart builds render final state.
- Camera moves become cuts; turntables stay static (manual drag allowed).
- Scrollytelling becomes a tabbed/step sequence.
- No parallax, no auto-rotation, no looping.
- Provide an in-app toggle that overrides the OS setting in both directions.

## 8. Performance budgets

| Metric | Budget |
|---|---|
| Entrance frame time | ≤ 16.7 ms p95 on a 2019 laptop |
| Concurrent animated elements | ≤ 25 |
| Concurrent rAF loops | ≤ 2 (one deck, one scene) |
| WebGL draw calls | ≤ 12 for a hero model |
| Chart points animated | ≤ 2,000 |
| Decoded image memory | ≤ 80 MB per slide |
| Total slide JS work on enter | ≤ 120 ms |

If a slide misses the budget, reduce the animation before reducing the content.

## 9. Failure modes and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Text flashes unstyled | font/JS race | preload fonts, render hidden until `document.fonts.ready` |
| Content jumps after entrance | layout-changing property animated | animate only transform/opacity; reserve space |
| Transition stutters | blur/shadow on huge layers | remove filter, use opacity/mask |
| Double slide visible | outgoing layer not removed | await transition promise, then dispose |
| Animation replays on back | enter runs on every mount | use a per-slide `hasEntered` flag for once-only reveals |
| 3D black frame | context initialized after transition | initialize during mount, show poster until ready |
| Focus lost after nav | slide replaced | move focus to slide heading with `tabindex="-1"` |

## 10. Choreography review checklist

- [ ] One primary motion per slide, justified in one sentence.
- [ ] Entrance completes before the first sentence is read.
- [ ] No animation carries meaning that is absent in the final static state.
- [ ] Presenter can skip, pause, or step every timed sequence.
- [ ] Reduced motion version preserves all content and hierarchy.
- [ ] Leaving the slide cancels every animation, loop, and listener.
- [ ] Two consecutive slides do not share the same entrance + layout.
- [ ] Screen recording reviewed at 1× speed and at 2× speed.
