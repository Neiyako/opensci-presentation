# Tool Selection for Scientific & Technical Visuals

Pick by output medium, data size, interaction need, and offline constraints — not by familiarity. One deck should use at most three visualization stacks; more increases bundle size, inconsistent styling, and cleanup bugs.

## 1. Decision table

| Need | First choice | Fallback | Avoid |
|---|---|---|---|
| Standard interactive charts in a web deck | ECharts | Plotly | hand-rolled SVG for many marks |
| Bespoke editorial marks, annotations, linked views | D3 | Observable Plot | ECharts custom series for complex layout |
| Rapid declarative charts / small multiples | Observable Plot or Vega-Lite | ECharts | D3 for simple bar charts |
| Python-authored figures | Plotly or Matplotlib → SVG/PNG | export from notebooks | live Python runtime in the browser |
| 3D product/assembly/terrain | Three.js | model-viewer for GLB | CSS 3D for real geometry |
| Large geospatial point clouds | Deck.gl | Three.js points | Leaflet with 100k DOM markers |
| Tile/vector maps | MapLibre GL JS | Leaflet | static screenshots for interactive maps |
| Simple schematic map | D3-geo / custom SVG | ECharts geo | full tile stack |
| Flow/architecture from text | Mermaid | Graphviz | manual SVG for > 20 nodes |
| Complex graph layout | Graphviz (precomputed) | D3 force with fixed seed | live force simulation during narration |
| Math | KaTeX | MathJax | images of formulas |
| Code highlighting | Shiki (build-time) or Prism | highlight.js | runtime regex highlighting |
| Animation timeline | WAAPI/CSS | Motion (motion.dev) | GSAP if license review is unresolved |
| Browser QA | Playwright | Puppeteer | manual-only review |

## 2. By output target

- **Live web deck**: ECharts + D3 + Three.js; lazy-load each per slide; dispose on leave.
- **Static PDF/print**: render charts to SVG at build time (ECharts SSR, D3 + jsdom, Plotly static export); no canvas-only marks. Text remains selectable where possible.
- **Offline single-file**: prefer ECharts (one bundle) and SVG; avoid tile maps and remote fonts; inline assets.
- **Embedded in another site**: iframe with fixed aspect ratio; expose a `?slide=` hash; avoid global CSS.
- **Video export**: Playwright screenshots + ffmpeg, or deterministic timeline rendering; don't rely on real-time rAF capture.

## 3. Bundle and performance

| Library | Approx. min+gzip | Notes |
|---|---:|---|
| ECharts (full) | ~330–400 KB | use `echarts/core` + only needed charts/components to cut 40–60% |
| ECharts (modular) | ~120–220 KB | preferred for decks |
| D3 (full) | ~90–100 KB | import submodules (`d3-scale`, `d3-shape`, …) |
| Three.js | ~150–180 KB | tree-shaken; addons extra |
| Plotly | ~1 MB+ | avoid in every-slide bundles; lazy-load one slide |
| Vega-Lite + Vega | ~400–600 KB | lazy-load |
| MapLibre GL JS | ~200–250 KB | lazy-load; tiles are network-bound |
| KaTeX | ~70–100 KB + fonts | load only on math slides |
| GSAP core | ~25–35 KB | plugins add size |

Rules: per-slide JS ≤ 250 KB gzip unless lazy-loaded after first paint; total initial JS ≤ 500 KB gzip; no more than one heavy 3D/chart library on the critical path.

## 4. SSR / build-time rendering

- ECharts supports server-side SVG rendering with `echarts.setPlatformAPI` / node-canvas; verify fonts are available at build time.
- D3 requires a DOM (jsdom) or a canvas implementation; test text metrics, which differ from browsers.
- Plotly static export uses Kaleido (Python) or Orca; pin versions.
- Three.js offline screenshots need headless WebGL (Playwright with Chromium flags); not all CI runners support it — record `NOT_RUN` if unavailable.
- KaTeX renders to HTML+CSS; self-host fonts and CSS for offline.

## 5. Interaction and accessibility

- Prefer libraries with keyboard/focus support; otherwise add a table view or textual summary.
- Canvas-based charts need an accessible alternative (data table, summary, `aria-label`).
- SVG charts can expose roles/labels per mark; avoid thousands of focusable nodes.
- Hover-only detail is insufficient on touch; provide tap/pin.
- Provide reduced-motion behavior for chart animations.

## 6. License notes (verify at integration time)

| Tool | License | Practical note |
|---|---|---|
| ECharts | Apache-2.0 | include NOTICE if required |
| D3 | ISC | permissive |
| Plotly.js | MIT | some bundled dependencies differ; check |
| Observable Plot | ISC | permissive |
| Vega-Lite | BSD-3-Clause | permissive |
| Three.js | MIT | permissive |
| Deck.gl | MIT | permissive |
| Leaflet | BSD-2-Clause | permissive |
| MapLibre GL JS | BSD-3-Clause | permissive; tile provider terms separate |
| KaTeX | MIT | fonts have their own licenses (check each) |
| Mermaid | MIT | permissive |
| Graphviz | EPL-1.0 | copyleft-ish; usable as a build tool, check distribution |
| GSAP | free-to-use license (not OSI) | verify current terms before redistribution |
| Motion (motion.dev) | MIT | permissive |
| Playwright | Apache-2.0 | permissive |
| Vite | MIT | permissive |

Never assume a font, map tile, icon set, or 3D model shares the library's license. Record every asset in `assets/ATTRIBUTION.md`.

## 7. Selection checklist

1. What is the data size and update frequency?
2. Does the chart need interaction, or is a static final state enough?
3. Is the deck offline/single-file? If yes, remove tile/network dependencies.
4. Does the library render to SVG (print-friendly) or only canvas?
5. What is the gzip cost on the critical path?
6. Can the library be disposed cleanly (listeners, WebGL context, timers)?
7. Is the license compatible with public release and commercial talks?
8. Is there an accessible fallback for the chosen marks?
