# PPTX Export Reference

This directory documents the editor contract behind `skills/pptx-export/SKILL.md` and `scripts/export-pptx.mjs`. Read the skill first; this file owns the exact formats, mappings and verification thresholds.

## Pipeline

```
designed deck
  → ?print=1&export=1 (all slides, final static state)
  → Playwright measurement of real DOM boxes and computed styles
  → PptxGenJS native text / shape / image / chart objects
  → OOXML post-pass (linear/radial gradFill, East Asian fonts, text overflow)
  → .pptx + fidelity report
  → programmatic verification + visual QA on the target fonts
```

The HTML deck is the source of truth. The `.pptx` is regenerated, never hand-edited. A full-slide picture is a verification failure, and a per-figure raster is a recorded tradeoff.

## Geometry

| HTML | PPTX |
| --- | --- |
| 1600 × 900 logical canvas | 13.333 × 7.5 in (16:9) |
| 1 px | 0.6 pt |
| element border box | shape/text frame position and size |
| CSS font-size / line-height in px | points × 0.6 |
| CSS letter-spacing in px | character spacing in points |
| CSS border width in px | line width in points, minimum 0.5 pt |

The exporter measures each `.deck-print__page`, converts its viewport rectangle to slide coordinates, and subtracts padding/borders for text content boxes.

## Annotation format

Annotations are placed on the source HTML, not on the generated PPTX.

```html
<!-- web-only chrome -->
<div class="scroll-hint" data-pptx="ignore">SCROLL ↓</div>

<!-- force a native text frame -->
<h2 data-pptx="text">图版不是自然的复印件。</h2>

<!-- force a native shape from background/border -->
<div class="plate-frame" data-pptx="shape"></div>

<!-- embed a picture even if the heuristic would miss it -->
<figure data-pptx="image"><img src="./assets/plate.webp" alt="…" /></figure>

<!-- rasterise one element, never the whole slide -->
<div class="complex-cartogram" data-pptx="figure"></div>

<!-- native chart with explicit data -->
<div class="chart" data-pptx="chart" data-pptx-chart='{
  "type": "bar",
  "data": [
    {"name": "丰度", "labels": ["S1","S2","S3"], "values": [420, 680, 1060]}
  ],
  "colors": ["2E7D6E", "B34A2F", "D9A441"],
  "showLegend": false,
  "showValue": true
}'></div>
```

| Attribute | Behaviour |
| --- | --- |
| `data-pptx="ignore"` | Skip the subtree. |
| `data-pptx="text"` | Force text extraction; the element must contain real text. |
| `data-pptx="shape"` | Force a native shape; fill/border/radius are read from computed style. |
| `data-pptx="image"` | Force an embedded image from an `<img>` or a background URL. |
| `data-pptx="figure"` | Rasterise this element at its measured box. |
| `data-pptx="chart"` | Parse `data-pptx-chart` and add a native chart. |
| `data-pptx-notes` | Override speaker notes for the slide. |

### Chart spec

```json
{
  "type": "bar | line | pie",
  "data": [
    {
      "name": "Series name",
      "labels": ["A", "B", "C"],
      "values": [1, 2, 3]
    }
  ],
  "colors": ["2E7D6E"],
  "horizontal": false,
  "stacked": false,
  "showLegend": false,
  "showValue": true
}
```

Rules:

- Every series must share the category labels. For pie, `labels` are slice names.
- Values must be finite numbers. The exporter rejects a spec it cannot render and falls back to a figure.
- Native charts are a re-composition, not a pixel copy. Re-style fonts, gridlines, labels and plot area for PowerPoint.
- Complex charts (error bars, custom renderers, multi-panel, mark lines) must stay figures unless the spec reproduces the annotation honestly.
- `--native-charts` only auto-converts simple category bar/line/pie charts. It skips stacked bars, mark lines, custom renderers and unsupported series.

## CSS → PPTX mapping

| CSS | Export behaviour |
| --- | --- |
| `color`, `background-color` | Native text/fill colour; alpha becomes transparency. |
| `background: linear-gradient(...)` | Native `a:gradFill` with stop positions and alpha. |
| `background: radial-gradient(... at x% y%)` | Native radial `a:gradFill`; the centre becomes the focus rectangle. Multiple radial stops are supported. |
| Multiple background layers / repeating gradients | Flattened to the background colour or the first gradient; warning recorded. |
| `border`, `border-radius` | Native line and rectangle/roundRect/ellipse. |
| `box-shadow` | Not mapped; warning recorded. |
| `clip-path: polygon(...)` | Ignored; approximated as a rectangle; warning recorded. |
| Pseudo-element background | Approximated as a rectangle from `::before`/`::after` offsets; warning recorded. |
| Pseudo-element text, `-webkit-text-stroke` | Not exported; warning recorded. |
| `mix-blend-mode`, `filter` on SVG | SVG skipped; warning recorded. |
| `background-clip: text` | Flattened to the computed solid text colour; warning recorded. |
| `transform: rotate()` | Native shape/image/text rotation (accumulated through positioned ancestors). |
| `object-fit: cover/contain` | Image sizing mode. |
| `<img>` | Embedded base64 picture; source fetched from the dev server or file URL. |
| `<canvas>` | Per-chart figure by default; native chart only with `data-pptx-chart` or `--native-charts`. |
| `<svg>` (unblended) | Per-figure raster at the element box. |
| `.math`, KaTeX, `<math>` | Per-formula figure; LaTeX source belongs in notes/alt text. |
| `<video>`, `<iframe>`, `<object>` | Not exported; warning recorded. |
| Web-only controls (`button`, sliders, hints) | Text may export; the control itself does not. Mark `data-pptx="ignore"` when it is not content. |

Text heuristics:

- A block element with only inline children becomes one text frame; nested block elements are exported separately.
- Runs keep their inline style (family, size, weight, italic, underline, colour, spacing).
- `<br>` becomes `breakLine`; adjacent same-style runs are merged; whitespace is normalised.
- Text is top-aligned by default, middle-aligned when flex/grid centers it or `vertical-align: middle` is used.
- `writing-mode: vertical-*` maps to `vert`/`eaVert`.
- Content overflow is allowed (`horzOverflow`/`vertOverflow="overflow"`) so tight display type is not silently clipped.

## Font policy

- Variable families are normalised: `Inter Variable` → `Inter`, `Newsreader Variable` → `Newsreader`, `Fraunces Variable` → `Fraunces`.
- Every run gets a Latin face plus an East Asian face. The EA face is injected as `a:ea` and `a:cs`; defaults:
  - macOS: `PingFang SC` (sans), `Songti SC` (serif).
  - Other platforms: `Microsoft YaHei` (sans), `SimSun` (serif).
- Override with `--ea-sans` / `--ea-serif`.
- The target machine must have the display fonts. A missing font changes wraps, title widths and table fits. Install fonts before visual QA; if a font cannot be licensed, choose and document a substitute before layout.
- PowerPoint may still substitute when a font is absent. Never call the export verified without checking the target machine.

## Report schema

The exporter writes `<out>.report.json`:

```json
{
  "tool": "opensci export-pptx",
  "generatedAt": "2026-12-09T…",
  "source": "http://127.0.0.1:5173/examples/…/?print=1&export=1",
  "output": "qa/pptx/deck.pptx",
  "canvas": { "width": 1600, "height": 900 },
  "fonts": { "eastAsianSans": "PingFang SC", "eastAsianSerif": "Songti SC" },
  "summary": {
    "slides": 11,
    "nativeTextElements": 322,
    "nativeShapeElements": 197,
    "images": 6,
    "nativeCharts": 0,
    "rasterFigures": 14
  },
  "verification": {
    "status": "PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE",
    "failedSlides": 0,
    "warnedSlides": 10,
    "slides": []
  },
  "warnings": [],
  "consoleErrors": [],
  "fidelity": { "pages": [] }
}
```

`verification.slides[]` includes per-slide `textChars`, `expectedTextChars`, `nativeShapes`, `pictures`, `charts`, Latin/EA fonts, `problems`, `warnings` and `status`.

Verification rules:

- Text parity below 90% on a slide with ≥40 meaningful characters is a failure.
- A picture covering ≥95% of the slide with fewer than 40 text characters is a full-slide-screenshot failure.
- Images must be embedded; an external `/image` relationship is a failure.
- Requested speaker notes must have a notes-slide relationship, otherwise a warning is recorded.
- Figures covering more than 60% of a slide are reported; that may be legitimate (a poster page) but must be recorded.
- `NOT_RUN` is not a pass. `CONDITIONAL_PASS` requires the warnings to be reviewed.

## Commands

```bash
# Export (run the dev server first)
npm run dev
npm run export:pptx -- --url http://127.0.0.1:5173/examples/scientific/ --out qa/pptx/scientific.pptx

# Verify an existing file against its report
node scripts/export-pptx.mjs verify qa/pptx/scientific.pptx --report qa/pptx/scientific.pptx.report.json

# Verify without the report: returns INSUFFICIENT_EVIDENCE (exit 2), never PASS
node scripts/export-pptx.mjs verify qa/pptx/scientific.pptx

# Keep per-figure PNGs for review
node scripts/export-pptx.mjs --url http://127.0.0.1:5173/examples/scientific/ --out qa/pptx/scientific.pptx --keep-figures qa/pptx/figures
```

When the skill is installed outside the repository, copy `scripts/export-pptx.mjs` into the working project and install the runtime tools there:

```bash
npm i -D pptxgenjs jszip @playwright/test
npx playwright install chromium
mkdir -p scripts
cp <skill-dir>/scripts/export-pptx.mjs scripts/export-pptx.mjs
```

The script resolves dependencies from the project it runs in, so run it from the project root. `verify` exits 0 for `PASS`/`CONDITIONAL_PASS`, 1 for `FAIL`, and 2 for `INSUFFICIENT_EVIDENCE`.

## Visual QA

1. Export and read the report.
2. Open the `.pptx` in the PowerPoint build the audience will use.
3. Capture every slide. Compare against `?print=1` HTML screenshots at 1600×900.
4. Check wrap, overflow, CJK glyphs, panel stacking, chart labels and notes.
5. Record `PASS`, `CONDITIONAL_PASS`, `FAIL`, `INSUFFICIENT_EVIDENCE` or `NOT_RUN`; fix at the source and re-export.

LibreOffice can render a second opinion, but on macOS it needs the system CJK font directories in fontconfig. The fontconfig recipe is in the skill. Without it, Chinese text renders as tofu even when the font is present in the `.pptx`.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Text missing in LibreOffice | CJK fonts not visible to fontconfig | Use the fontconfig recipe; verify in PowerPoint too. |
| Title wraps differently | Missing display font or a too-narrow text box | Install the font; widen/reflow the source element. |
| `figure raster failed: navigation` | Vite HMR reloaded the page mid-export | Stop editing, let the server settle, re-run. |
| `figure raster failed: Element is not attached` | The chart/SVG re-rendered during capture | Re-run with a longer `--settle`; avoid resizing during export. |
| Background panel missing | It is a pseudo-element or `clip-path` composition | Rebuild it as real elements; re-export. |
| Blended SVG skipped | `mix-blend-mode`/`filter` cannot be reproduced | Rebuild as an export-safe SVG/PNG or accept a recorded omission. |
| Formula is a figure | KaTeX has no native PowerPoint equivalent in this exporter | Keep the LaTeX source in notes; accept the figure, or supply an equation object manually. |
| Native chart colors/layout differ | PowerPoint chart layout is not the HTML chart | Restyle the native chart or use a figure. |
| Notes missing | Notes relationship absent | Check `SlideMeta.notes` / `data-pptx-notes`; inspect the report warning. |
| Images external | The source URL survived as a link | Ensure the image resolves locally; the exporter embeds fetched bytes. |

## Known limits

- Web interactions, motion, fragments, 3D and live controls collapse to one static state.
- Pseudo-element text, CSS counters, `clip-path` polygons and complex masks are not native.
- Multi-layer gradients and repeating textures are flattened or skipped with a warning.
- Text metrics differ between browser, PowerPoint and LibreOffice; visual QA on the target fonts is mandatory.
- PowerPoint equation objects are not generated; formulas are per-formula figures.
- The exporter does not create slide masters, theme colours or reusable layouts. It creates positioned objects on a blank 16:9 slide.

These limits are not permission to ship a screenshot deck. They are the list of things to design around, or to record as conditional.
