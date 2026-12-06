# Deck Runtime Architecture

Canonical architecture for OpenSci decks: framework-agnostic, fixed-aspect canvas, per-slide lifecycle, deterministic cleanup. The runtime must work with any rendering library (vanilla, Vue, React) and remain readable offline.

## 1. Design invariants

1. **Fixed design canvas**: 1600×900 (16:9). All slide layout is authored in this coordinate space; the runtime scales the whole canvas, never reflows slide internals.
2. **One slide mounted at a time** (except during a transition and print mode). This bounds DOM, WebGL, and chart memory.
3. **Every resource has an owner**: charts, 3D scenes, listeners, timers, observers are created in mount and released in dispose.
4. **Navigation is a state machine**, not ad-hoc event handlers. Overlays (overview, help, chapter menu) are explicit states.
5. **Content is readable without JavaScript animations**: reduced motion and static final states are first-class.
6. **No network at presentation time** for critical assets: fonts, images, models, and libs are local.

## 2. DOM structure

```html
<div id="app" class="deck" data-theme="scientific" data-reduced-motion="false">
  <div class="deck-stage">
    <div class="deck-canvas" style="--scale: 0.8">
      <!-- absolutely positioned slide layers -->
      <section class="slide-layer is-current" data-slide-id="opening">
        <article class="slide">…</article>
      </section>
      <section class="slide-layer is-leaving">…</section>
    </div>
  </div>

  <header class="deck-chrome deck-topbar">…chapter…</header>
  <div class="deck-chrome deck-progress" role="progressbar">…</div>
  <div class="deck-chrome deck-controls">…</div>

  <div class="deck-overlay" data-overlay="overview" hidden>…</div>
  <div class="deck-overlay" data-overlay="help" hidden>…</div>
  <aside class="deck-notes" hidden>…</aside>
  <div class="deck-toast" aria-live="polite"></div>
</div>
```

Canvas scaling:

```ts
const scale = Math.min(stage.clientWidth / 1600, stage.clientHeight / 900);
canvas.style.transform = `translate(-50%, -50%) scale(${scale})`;
canvas.style.setProperty('--inv-scale', String(1 / scale)); // for fixed-size UI inside canvas
```

Use `ResizeObserver` on the stage, throttled to rAF. Never scale with `zoom` (layout differences) and never use CSS `vw` units inside slide content.

## 3. Slide contract

```ts
export interface SlideContext {
  deck: DeckApi;
  signal: AbortSignal;        // aborted on leave
  reducedMotion: boolean;
  quality: 'high' | 'low';
  isPresenting: boolean;
}

export interface SlideHandle {
  el: HTMLElement;
  enter?(): void | Promise<void>;
  leave?(): void | Promise<void>;
  resize?(width: number, height: number): void;
  dispose?(): void;           // must be synchronous and idempotent
}

export interface SlideDefinition {
  id: string;
  title: string;
  chapter?: string;
  notes?: string;
  transition?: TransitionName;
  factory: (ctx: SlideContext) => SlideHandle | Promise<SlideHandle>;
}
```

Lifecycle order on navigation:

1. `outgoing.leave()` (stop timers, pause media)
2. mount incoming DOM (hidden)
3. wait for fonts/images that affect layout (`document.fonts.ready`, image decode)
4. start transition
5. `incoming.enter()` (reveal animations)
6. after transition + enter: `outgoing.dispose()`; remove layer

On interrupted navigation: cancel the in-flight transition, dispose the never-shown slide, keep the current slide mounted.

## 4. Transition engine

- Two layers: `.is-current` and `.is-leaving`.
- Transitions are pure functions of `(outgoingEl, incomingEl, direction)` returning a `Promise`.
- Prefer WAAPI for composited transforms; set `will-change` only during the transition, then remove.
- Do not animate `filter: blur()` on full-screen layers; use opacity/clip-path.
- Lock navigation during a transition unless the user presses next again (skip to end).
- `prefers-reduced-motion` and the in-app toggle force `transition = 'none'`.

```ts
async function runTransition(name, outEl, inEl, signal) {
  const anims = transitions[name](outEl, inEl);
  await Promise.all(anims.map(a => a.finished));
  if (signal.aborted) return;
}
```

## 5. Reveal system

Elements opt in with `data-reveal`:

```html
<h1 data-reveal="up" data-delay="80">Title</h1>
<p data-reveal="fade">Subtitle</p>
```

- Runtime collects `[data-reveal]` in DOM order, computes stagger `index * 60ms + data-delay`, and animates transform/opacity.
- `data-reveal="mask" | "scale" | "blur" | "clip"` supported; unknown values fall back to fade.
- `reducedMotion` shows everything instantly.
- A slide can opt out with `data-reveal="off"` and run its own choreography.
- Never reveal essential text only after a click; on first visit the final state must be reachable within 1.5 s.

## 6. Charts

```ts
export interface ChartHandle {
  update(data: unknown): void;
  resize(): void;
  dispose(): void;
}

export function mountChart(el: HTMLElement, option: ECOption, ctx: SlideContext): ChartHandle {
  const chart = echarts.init(el, theme, { renderer: 'canvas', devicePixelRatio: Math.min(2, devicePixelRatio) });
  chart.setOption(option);
  const ro = new ResizeObserver(() => chart.resize());
  ro.observe(el);
  ctx.signal.addEventListener('abort', () => { ro.disconnect(); chart.dispose(); });
  return { update: d => chart.setOption(d), resize: () => chart.resize(), dispose: () => chart.dispose() };
}
```

Rules: lazy-import the chart library on first chart slide; dispose on leave; do not keep a global chart registry; downsample > 2,000 points; static final state available.

## 7. Three.js scenes

- Initialize during mount with a poster visible.
- One rAF loop per active scene; render only when visible and `!document.hidden`.
- Use a `ResizeObserver` for sizing; cap DPR at 2 (1.5 low-end).
- On `signal.abort`: cancel loop, dispose geometries/materials/textures, remove controls, `renderer.dispose()`, `forceContextLoss()`.
- Never create a renderer per slide visit without disposing; check `renderer.info.memory` in dev.
- Provide a static poster and a WebGL-failure branch.

## 8. State and URL

- Deck state: `{ index, overlay, notesOpen, timer, reducedMotion, exploreMode }`.
- URL: `#<slide-id>`; update with `history.replaceState` on each navigation (or pushState if back-button navigation is desired). Parse on boot; invalid → first slide + toast.
- Session: store `{deckId, index, updatedAt}` in `sessionStorage`; restore only if the hash is absent.
- Timer: `{startedAt, accumulatedMs, running}`; compute from timestamps, not intervals; persist in sessionStorage.
- Never store large data in the URL; only IDs and simple flags.

## 9. Presenter channel

- Parent deck opens `presenter.html?deck=<id>` with `window.open`.
- Channel: `BroadcastChannel('opensci:' + deckId)`; fallback to `window.opener.postMessage`.
- Parent → presenter (on change + 1 s heartbeat):
  ```ts
  { type:'state', index, total, title, notes, nextTitle, nextNotes,
    elapsedMs, running, chapter, url }
  ```
- Presenter → parent:
  ```ts
  { type:'cmd', cmd:'next'|'prev'|'goto'|'timer:start'|'timer:pause'|'timer:reset', index? }
  ```
- Presenter must be usable without the popup (notes panel fallback).
- Handle popup-blocked, closed window, and stale channel states; show "presenter disconnected" after 3 missed heartbeats.
- Never auto-open the presenter window; require a user gesture.

## 10. Overview, notes, help

- Overlays are dialogs: focus trap, Esc close, return focus to trigger, `aria-modal="true"`.
- Overview cards use precomputed metadata, not live slide clones; current slide highlighted; click navigates.
- Notes panel is an overlay that does not resize the canvas; show "no notes" explicitly.
- Help lists only implemented shortcuts (generate from the keymap registry).

## 11. Print / PDF mode

- `?print=1` mounts every slide sequentially into `.print-document`, each as a 1600×900 page.
- CSS:
  ```css
  @page { size: 1600px 900px; margin: 0; }
  .print-document { display: block; }
  .print-page { width: 1600px; height: 900px; break-after: page; overflow: hidden; }
  ```
- Render charts synchronously to final state; no animations; no video; 3D slides use posters or a pre-rendered canvas snapshot.
- Hide chrome/overlays; ensure text is selectable where possible.
- Verify page count equals slide count and no content is clipped.

## 12. Error handling

- Global `window.onerror` / `unhandledrejection` → show a non-blocking toast, log to console, never blank the deck.
- Asset failure → placeholder with alt text + a visible marker; do not silently show an empty box.
- Chart/3D failure → static fallback + message in notes.
- Invalid slide id → first slide + toast.
- Never swallow errors in QA; the QA harness fails on console errors.

## 13. File organization

```text
engine/src/
  deck.ts           state machine, navigation, chrome
  transitions.ts    transition functions
  reveal.ts         data-reveal choreography
  chart.ts          ECharts lifecycle wrapper
  three.ts          Three.js lifecycle helpers
  math.ts           KaTeX helper
  keys.ts           keymap registry
  presenter.ts      BroadcastChannel protocol
  print.ts          print mode
  styles/           engine.css, chrome.css, print.css
```

Slide modules live with each deck; shared visual components live in `components/`. The engine knows nothing about deck content.

## 14. Runtime tests

- Navigate all slides forward/back; assert one mounted slide after each transition.
- Open/close every overlay; assert focus returns.
- Reload on slide N; assert restore.
- Presenter window sync both directions; kill it; assert reconnect notice.
- Reduced motion: assert no transform animations > 100 ms.
- Print mode: assert page count and no overflow.
- Memory: visit all slides twice; assert WebGL contexts and listeners do not accumulate.
