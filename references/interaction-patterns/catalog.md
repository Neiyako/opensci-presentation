# Interaction Pattern Catalog — 25 Patterns

Every control must have a job, a state, and a failure mode. If a button does nothing in the final build, remove it or implement it. Decorative affordances are defects.

## Global keyboard map (default deck)

| Key | Action |
|---|---|
| `→` `Space` `PageDown` | next (first press completes entrance) |
| `←` `PageUp` | previous |
| `Home` / `End` | first / last slide |
| `G` | overview grid |
| `C` | chapter menu |
| `S` | speaker notes |
| `P` | presenter window |
| `T` | timer start/pause |
| `F` | fullscreen |
| `Esc` | close overlay / exit explore mode |
| `?` | shortcut help |
| `1–9` | jump to chapter |

All controls must also be reachable by Tab with a visible focus ring (`:focus-visible`, ≥ 2 px, 3:1 contrast).

---

## 1. Keyboard Deck Navigation

- **Job**: advance/retreat without looking at the screen.
- **Affordance**: no visible control needed; optional hint in help.
- **States**: idle, transition-locked, overlay-open (keys route to overlay).
- **A11y**: don't hijack keys while focus is in an input/slider; announce slide change via `aria-live="polite"`; keep focus on the slide heading.
- **Implementation**: single keydown handler; ignore `event.repeat` for navigation; prevent default for Space/arrows only when the event target is not interactive.
- **Failure**: arrows scroll a slide-local scroll area; Space presses a focused button.

## 2. Touch Swipe & Gestures

- **Job**: navigate on tablets/phones and touch laptops.
- **Affordance**: subtle edge chevrons on first visit; progress bar draggable.
- **States**: horizontal swipe > 50 px or velocity > 0.35 px/ms advances; vertical scroll inside `[data-scroll]` wins.
- **A11y**: never the only navigation method; on-screen prev/next buttons.
- **Implementation**: Pointer Events with `touch-action: pan-y`; track pointerId; ignore multi-touch pinch.
- **Failure**: swipe conflicts with chart drag; accidental slide change while annotating.

## 3. Progress Bar & Slide Counter

- **Job**: answer "where am I / how long is this?".
- **Affordance**: thin bar (2–4 px) + `03 / 12`; hover reveals chapter label.
- **States**: current index, chapters as segments, transition state.
- **A11y**: `role="progressbar"` with `aria-valuenow/min/max`; counter is text, not an image.
- **Implementation**: CSS width from index; segments from chapter boundaries; click a segment to jump.
- **Failure**: progress reflects scroll rather than slide; counter hides in fullscreen.

## 4. Overview Grid

- **Job**: jump anywhere; see narrative shape.
- **Affordance**: `G` or grid icon; cards with number, chapter, title, layout thumbnail.
- **States**: open/closed; current highlighted; keyboard focus within grid.
- **A11y**: `role="dialog"` + `aria-modal="true"`; focus trap; Esc closes and returns focus; arrow keys move, Enter selects.
- **Implementation**: precomputed metadata; thumbnails as lightweight layout diagrams, not live clones; lazy render.
- **Failure**: grid becomes a wall of identical cards; opening it pauses nothing (3D keeps running).

## 5. Chapter Menu

- **Job**: jump by idea, not by slide number.
- **Affordance**: chapter name in top bar, chevron, or `C`.
- **States**: closed, open, current chapter marked.
- **A11y**: menu button `aria-expanded`; items are links/buttons; Esc closes.
- **Implementation**: chapter list from deck metadata; clicking goes to first slide of chapter.
- **Failure**: chapters don't match title cards; duplicate names; menu overlays content with no dismiss.

## 6. Presenter Notes Panel

- **Job**: read notes without leaving the slide.
- **Affordance**: `S`, notes icon; side panel 320–420 px.
- **States**: hidden, visible, empty (explicit "no notes" state).
- **A11y**: panel `role="complementary"`; toggle is a button with `aria-pressed`; notes are selectable text.
- **Implementation**: notes from slide metadata; panel does not resize the 1600×900 canvas (overlay or letterbox shift).
- **Failure**: notes cause layout shift; notes contain the only copy of key facts.

## 7. Presenter Window (Dual Screen)

- **Job**: see current/next slide, notes, and clock while audience sees only the deck.
- **Affordance**: `P` opens a popup; instructions if blocked.
- **States**: connected, disconnected, reconnecting; timer running/paused.
- **A11y**: all controls keyboard accessible; status announced.
- **Implementation**: `BroadcastChannel` or `postMessage`; parent sends `{index,total,title,notes,nextTitle,nextNotes,elapsed,running}`; child sends `next/prev/timer` commands; heartbeat every 1 s.
- **Failure**: popup blocked silently; child drifts out of sync after refresh; presenter controls navigate the audience window unintentionally.

## 8. Presentation Timer

- **Job**: pace the talk.
- **Affordance**: `T`; mm:ss in chrome/presenter; pause/reset.
- **States**: stopped, running, paused; optional target-time warning at 80/100%.
- **A11y**: timer is not `aria-live` every second (noise); announce state changes only.
- **Implementation**: one clock based on `performance.now()` + accumulated pauses; persist state in sessionStorage.
- **Failure**: timer restarts on slide change; tab throttling causes drift (compute from timestamps, not ticks).

## 9. Fullscreen Presentation Mode

- **Job**: remove browser chrome for projection.
- **Affordance**: `F` and a button; Esc exits.
- **States**: windowed, fullscreen, unsupported (hide button or explain).
- **A11y**: fullscreen change announced; focus remains on the deck.
- **Implementation**: `requestFullscreen()` on the stage; listen to `fullscreenchange`; handle rejection.
- **Failure**: fullscreen on the wrong element; UI unreachable after exit; iOS Safari limitations unhandled.

## 10. URL & Session State Restore

- **Job**: reload without losing place; share a link to a slide.
- **Affordance**: hash `#slide-id`; optional copy-link button.
- **States**: valid id, invalid id (fallback to first + toast), no hash.
- **A11y**: hash change doesn't steal focus unexpectedly; announce restored slide.
- **Implementation**: read hash on boot; `history.replaceState` on navigation (or pushState for back support); sessionStorage fallback.
- **Failure**: hash updates fight the router; private mode storage exceptions; stale hash after content changes.

## 11. Shortcut Help Overlay

- **Job**: make keyboard power discoverable.
- **Affordance**: `?` and a small hint in the first slide footer.
- **States**: open/closed; grouped by navigation/presentation/content.
- **A11y**: dialog + focus trap; Esc closes; list is real text.
- **Implementation**: static markup; suppress when focus is in a text field.
- **Failure**: help lists unimplemented shortcuts; overlay blocks the deck permanently.

## 12. Parameter Slider

- **Job**: let the audience see how an input changes an output.
- **Affordance**: labeled slider + numeric readout + reset.
- **States**: default, dragging, keyboard-adjusted, disabled.
- **A11y**: native `<input type="range">`; explicit label; arrow keys ±step; output linked with `aria-describedby`.
- **Implementation**: debounce heavy recompute to rAF; update chart via `setOption`; keep data truthful (show model assumptions).
- **Failure**: slider changes a chart without updating axes/units; reset missing; 60 fps lost on input.

## 13. Multi-condition Filter

- **Job**: narrow a dataset to a meaningful subset.
- **Affordance**: chips/checkboxes/selects with active count and "clear all".
- **States**: all, subset, empty result (show "no matches" + clear).
- **A11y**: fieldset/legend; `aria-pressed` for chips; announce result count.
- **Implementation**: one filter state object; derived data memoized; URL-encodable.
- **Failure**: filters silently exclude data; empty state indistinguishable from loading.

## 14. Linked Charts (Brushing & Linking)

- **Job**: compare variables across panels.
- **Affordance**: hover/brush on one panel highlights corresponding marks in others.
- **States**: idle, brushed range, cleared.
- **A11y**: provide a table view or textual summary; brushing is enhancement, not the only path.
- **Implementation**: shared selection store; ECharts `dispatchAction({type:'highlight'})`; D3 shared data join.
- **Failure**: highlight mismatched keys; brushed state persists invisibly; performance collapse on large data.

## 15. Drill-down

- **Job**: move from aggregate to detail without losing context.
- **Affordance**: click a bar/region/node; breadcrumb back.
- **States**: level 0/1/2; loading; empty.
- **A11y**: breadcrumb is nav; announce level change; Esc/back returns.
- **Implementation**: hierarchical data; keep parent context visible (small multiples or breadcrumb + summary).
- **Failure**: dead-end detail; no way back; axis changes without telling the user.

## 16. Dynamic Sorting

- **Job**: rank entities by a chosen metric.
- **Affordance**: sort control (metric + direction) or clickable headers.
- **States**: metric, ascending/descending, stable tie-break.
- **A11y**: `aria-sort` on headers; announce the new order summary.
- **Implementation**: keyed transitions; bars animate position, labels stay legible.
- **Failure**: sorting only labels, not marks; ties shuffle every render; animation hides rank changes.

## 17. Layer Toggle / Switch

- **Job**: show/hide overlays (labels, boundaries, anomalies).
- **Affordance**: switches with color keys, not mystery icons.
- **States**: on/off; disabled with reason.
- **A11y**: `role="switch"` + `aria-checked`; label names the layer.
- **Implementation**: toggle visibility/opacity, keep layout stable; legend updates.
- **Failure**: layer state invisible; toggling changes the story's meaning without a caption.

## 18. Tabs

- **Job**: switch between parallel views of the same subject.
- **Affordance**: horizontal tab list with clear active state.
- **States**: active, focus, disabled; content panel.
- **A11y**: `role="tablist"/"tab"/"tabpanel"`; arrow keys move, Home/End; `aria-selected`.
- **Implementation**: mount panels lazily; preserve scroll/zoom state per tab.
- **Failure**: tabs as fake pagination; content jumps height; no keyboard support.

## 19. Accordion

- **Job**: reveal detail on demand without leaving the slide.
- **Affordance**: row with title + chevron; one or many open.
- **States**: collapsed/expanded; first open optional.
- **A11y**: button with `aria-expanded` + `aria-controls`; heading structure.
- **Implementation**: animate grid-template-rows or max-height with measured content; no layout jank.
- **Failure**: hidden content is essential; animation clips text; multiple open pushes content off-slide.

## 20. Tooltip & Popover

- **Job**: define a term or expose a value without a new slide.
- **Affordance**: dotted underline / info marker; tooltip on hover+focus; popover on click for rich content.
- **States**: closed, open, pinned, dismissed.
- **A11y**: tooltip referenced by `aria-describedby`; Esc closes; focusable trigger; popover with `aria-expanded`.
- **Implementation**: CSS anchor positioning where supported, JS fallback; flip to stay in canvas.
- **Failure**: hover-only on touch; tooltip covers the chart; content unreadable at projection distance.

## 21. Hotspot Annotations

- **Job**: annotate an image/diagram/3D object at the point of interest.
- **Affordance**: numbered dots with a pulse on first reveal; click opens a card.
- **States**: idle, active, visited; list alternative.
- **A11y**: buttons with accessible names ("Annotation 2: lidar mount"); a visible list mirrors hotspots.
- **Implementation**: absolute % coordinates over the visual; 3D projected coordinates updated per frame; clamp cards.
- **Failure**: hotspots drift on resize; unlabeled dots; no keyboard path.

## 22. Interactive Architecture Diagram

- **Job**: explore a system's components and connections.
- **Affordance**: nodes hover/focus, click selects, detail panel shows responsibility and interfaces.
- **States**: default, hover, selected, dimmed, filtered by layer.
- **A11y**: nodes are focusable with names; edges described in text; a table/list view exists.
- **Implementation**: SVG with computed layout; no force simulation after initial settle; keyboard arrow traversal optional.
- **Failure**: hairball edges; click does nothing; detail panel covers the diagram; color-only encoding.

## 23. 3D Orbit / Zoom / Pan

- **Job**: inspect a model or scene.
- **Affordance**: drag to orbit, wheel/pinch to zoom, right-drag/two-finger to pan; reset view button.
- **States**: idle, interacting, auto-rotate (paused on interaction), reset.
- **A11y**: keyboard alternatives (arrow keys orbit, +/- zoom, 0 reset); a "static image + description" fallback.
- **Implementation**: OrbitControls with damping; clamp distance/polar; `touch-action: none` only over the canvas.
- **Failure**: page scroll trapped; camera goes inside geometry; no reset; auto-rotate during narration.

## 24. 3D Explode & Camera Presets

- **Job**: explain assembly or move to a known viewpoint.
- **Affordance**: explode slider/step button; named view buttons (front/top/detail).
- **States**: assembled, partially exploded, exploded; active preset.
- **A11y**: slider is native range; preset buttons labeled; state announced.
- **Implementation**: precomputed offsets; lerp with damping; tween camera with `ease-in-out`; cancel on input.
- **Failure**: explode direction inconsistent; labels detach; presets clip through objects.

## 25. Live Code / Math Stepper

- **Job**: explain code or a derivation step by step.
- **Affordance**: step buttons + highlighted current line/term; optional run for safe code.
- **States**: step 0..n, running, error, reset.
- **A11y**: code is text with line numbers; current line indicated by more than color; KaTeX output has a text alternative.
- **Implementation**: pre-highlighted lines (Shiki/Prism) toggled by state; math rendered with KaTeX; never execute untrusted code.
- **Failure**: syntax highlighting loads late and flashes; steps out of order; run button without sandbox.

---

## Interaction audit

1. Click every button in the built deck; any no-op is a bug.
2. Tab through the whole deck; focus must never disappear or land behind an overlay.
3. Test keyboard-only, touch-only, and reduced-motion paths.
4. Check empty/loading/error states for every data interaction.
5. Verify overlay dismissal returns focus to the trigger.
6. Confirm all controls have accessible names and ≥ 24×24 px targets (≥ 44×44 recommended on touch).
