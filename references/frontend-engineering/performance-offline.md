# Performance & Offline Delivery

The presentation must open on a conference laptop, in airplane mode, on a projector, without a build step. Performance is part of the design.

## 1. Budgets

| Metric | Target | Hard limit |
|---|---|---|
| Initial HTML+CSS+JS (gzip) | ≤ 300 KB | 600 KB |
| First contentful paint (local) | ≤ 1.0 s | 1.8 s |
| Slide transition | 60 fps | ≥ 45 fps |
| Slide enter JS work | ≤ 120 ms | 250 ms |
| Chart slide JS (gzip, lazy) | ≤ 250 KB | 400 KB |
| 3D model (gzip) | ≤ 3 MB | 6 MB |
| Total deck assets (gzip) | ≤ 8 MB | 15 MB |
| Memory after visiting all slides twice | stable | +20% growth |
| Font files on critical path | ≤ 2 families, ≤ 4 files | 6 files |

Measure with Chrome DevTools Performance and `PerformanceObserver` long tasks; record numbers in the QA report, not just impressions.

## 2. Loading strategy

- **Critical**: engine CSS, theme tokens, first slide markup, first-slide fonts/images.
- **Preload**: next slide's hero image and fonts (`<link rel="preload">` or `new Image()` after first paint).
- **Lazy**: chart libraries, Three.js, KaTeX, heavy slide modules. Dynamic `import()` per slide type.
- **Never**: preload every slide's media or initialize every 3D scene at boot.
- Slide modules may be code-split; the overview needs only metadata, not content.
- Show a poster/skeleton for lazy media; never a blank white area.

## 3. Fonts

- Self-host WOFF2. Subset Latin; use unicode-range for CJK. System CJK fallback is acceptable for body if the deck must stay small, but test on Windows/macOS.
- Declare `font-display: swap` for body, `optional` for decorative display if layout shift is unacceptable.
- Preload only the weights used above the fold (usually 2).
- Avoid loading a full CJK font (10–20 MB); use system stacks or subset to the actual glyphs used (pyftsubset / fonttools).
- Lock fallback metrics with `size-adjust`/`ascent-override` when swapping would shift layout.
- Verify `document.fonts.ready` before measuring or revealing text.

## 4. Images

- Serve AVIF/WebP with a JPEG fallback; keep hero ≤ 300 KB at 1920×1080, thumbnails ≤ 60 KB.
- Set explicit `width`/`height` or `aspect-ratio` to prevent layout shift.
- Use `loading="lazy"` and `decoding="async"` for below-the-fold images; eagerly decode the current slide's hero.
- Do not upscale a small image to full bleed; choose a higher-resolution source or reframe.
- Provide alt text; decorative images use `alt=""`.
- Localize all images; no hotlinks to Unsplash/NASA at presentation time.

## 5. 3D and charts

- Merge static meshes; instance repeated parts; cap draw calls at 12.
- Use Draco/Meshopt compression; keep textures ≤ 2048²; share materials.
- Render on demand when idle (no continuous rAF if nothing moves), and pause when `document.hidden`.
- Cap DPR at 2 (1.5 low-end); reduce shadow quality or disable shadows on low-end.
- Charts: downsample > 2,000 points; disable animation on low-end; use `echarts/core` modular imports.
- Dispose every chart/scene on slide leave; verify `renderer.info.memory` stays flat.

## 6. Low-end and accessibility fallbacks

Detect conservatively:

```ts
const lowEnd =
  navigator.hardwareConcurrency <= 4 ||
  (navigator as any).deviceMemory <= 4 ||
  matchMedia('(prefers-reduced-data: reduce)').matches;
```

- Low-end: DPR 1.5, no shadows, no post-processing, shorter animations, static chart final states, 2D fallback for heavy 3D.
- Reduced motion: no auto-rotation, no parallax, no camera moves, instant reveals.
- WebGL failure: poster + annotations; keep all facts visible.
- Offline: no remote fonts, tiles, or CDNs; show a clear message if a non-critical asset fails.

## 7. Offline delivery

Recommended order:

1. **Built static site + local server**: `npm run build` then `npm run serve` (or `python3 -m http.server`). Works without internet; requires Node/Python.
2. **Single-file HTML per deck**: inline JS/CSS/assets; open directly from disk. Best for a USB stick; large file size.
3. **Portable folder**: `dist/` + a tiny `serve` script + README with double-click instructions.
4. **PDF export**: static fallback for pages that do not depend on interaction; do not promise interactivity.

Checklist:

- [ ] Open with Wi-Fi off; every slide renders.
- [ ] Clear browser cache; reload; still works.
- [ ] No request to any external domain in DevTools Network.
- [ ] Fonts render (no fallback flash) offline.
- [ ] 3D models and images load from relative paths.
- [ ] File paths are relative (`base: './'`), not absolute `/assets/...`.
- [ ] A README explains how to start the local server and which browser to use.

## 8. Deployment

- Static hosting (GitHub Pages, Netlify, Vercel, S3) with relative base; no server runtime.
- Set long cache for hashed assets, short cache for `index.html`.
- Enable compression (Brotli/gzip) and correct MIME types for `.glb`, `.woff2`, `.wasm`.
- Provide a `404` fallback to `index.html` only if using client-side routing; hash routing avoids this.
- Pin dependency versions; commit the lockfile.
- Keep a `dist/` artifact or a release zip for offline use; document the build command.

## 9. Performance QA

```bash
# Build and check sizes
npm run build
du -sh dist
find dist -name '*.js' -o -name '*.css' | xargs du -h | sort -h | tail -20
```

- Lighthouse: performance ≥ 85 on desktop; do not use the score as a visual-quality proxy.
- Long tasks: none > 200 ms during slide transitions.
- Memory: visit each slide twice; heap and GPU memory return near baseline.
- Projector test: 1280×720, 60 Hz, 3 m viewing distance; text remains legible.
- Record the device/browser used for every performance claim; `NOT_RUN` is not a pass.
