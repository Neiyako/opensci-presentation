---
name: pptx-export
description: Delivers an OpenSci-designed deck as a genuinely editable PowerPoint (.pptx) when a report, defense or client handoff requires that file. Keeps the HTML deck as the source of truth, then rebuilds text, shapes, images, math and charts as native PowerPoint objects instead of screenshotting slides, and records every approximation in a fidelity report. Use when the user says the deliverable must be PowerPoint. Triggers: "必须交PPT", "要可编辑的pptx", "汇报要用PowerPoint", "导出PPT", "editable PowerPoint", "export deck to pptx", "PPTX handoff". Not for editing an existing .pptx (use the pptx skill) and not for PDF-only delivery (use deployment-delivery).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# PPTX Export

## Role

Deliver a designed OpenSci deck as a `.pptx` without betraying it. The HTML deck remains the source of truth; the PowerPoint file is a native derivative. Text stays editable text, backgrounds and rules stay native shapes, images stay embedded pictures, and data graphics either become native charts or honest per-figure assets. A full-slide screenshot, a printed HTML page pasted as an image, or a slide-sized PDF page is a failed export.

The export is also an argument about editability. Record what is native, what is approximated, and what is omitted. Never let a clean-looking `.pptx` imply that motion, 3D, hover states or live controls survived the conversion.

## Gate 0 — is PowerPoint actually required?

Ask only when the answer changes the work. If the audience accepts a hosted deck, a PDF handout, or the browser deck, do not export; route to `deployment-delivery`. Proceed when the user says a `.pptx` is mandatory, a submission portal only accepts PowerPoint, or the client will edit the file themselves.

Before design starts, collect:

- Target machine and PowerPoint version; macOS vs Windows changes the CJK fallback fonts.
- Whether the file must be edited by non-designers, and which parts must remain editable (text, charts, tables, images).
- Required aspect ratio (default 16:9), language, brand fonts, template or master slide constraints.
- Whether animations, fragments, presenter notes or speaker notes must survive. Motion and interaction cannot be represented faithfully in a static `.pptx`; agree on the static state now.
- Which pages are data graphics, formulas, 3D, or interaction-heavy. These decide the export strategy before layout.

## Export contract before layout

Design the deck so the export can be native. Retrofitting a web-only composition is the main cause of a low-quality `.pptx`.

- Use the engine's fixed 1600×900 canvas and one `.slide` per page. The exporter reads `?print=1` pages, so every page must render in print mode without interaction.
- Prefer real elements over pseudo-elements for any visible panel, band, card or rule. Pseudo-element backgrounds are approximated as rectangles; pseudo-element text and `clip-path` polygons are not native.
- Keep export-critical type, panels and figures as separate elements with stable bounding boxes. Avoid `background-clip: text`, blend modes, filters, masks and transform chains on content that must stay faithful.
- Mark web-only chrome (`data-pptx="ignore"`): hints, progress bars, hover controls, "scroll" arrows and presenter-only UI. Do not export controls the audience never sees.
- If a slide uses a static state of an interactive component, build that state explicitly. Do not rely on a hover-only or animation-only state being visible in print mode.
- Put the intended static state on the slide. Fragments and steps must all be visible in the export; the exporter forces `[data-step]` visible, but the underlying content still has to exist.

### Annotation contract

Use attributes on the source elements; do not hand-edit the generated `.pptx`.

| Annotation | Effect |
| --- | --- |
| `data-pptx="ignore"` | Skip this subtree; use for web-only controls and debug chrome. |
| `data-pptx="text"` | Force the element to export as a native text frame. |
| `data-pptx="shape"` | Force a native shape from the element's fill, border and radius. |
| `data-pptx="image"` | Force an embedded image from an `<img>` or background URL. |
| `data-pptx="figure"` | Rasterise this one element as a figure asset, never the slide. Use only when the element cannot be rebuilt. |
| `data-pptx="chart"` | Read a native chart spec from `data-pptx-chart`. |
| `data-pptx-chart='{"type":"bar",...}'` | Explicit native chart data; see the reference. |
| `data-pptx-notes="..."` | Override speaker notes for the slide. |

Anything not annotated follows the exporter's heuristics: headings/paragraphs become text, boxes with fills/borders become shapes, `<img>` becomes a picture, `.math`/KaTeX becomes a formula figure, canvases become chart figures by default. Heuristics are a fallback, not a design strategy.

### Charts

The default is a faithful per-chart figure. A rasterised chart is acceptable because it is one figure asset, not a screenshot of the slide; it keeps the visual language and scientific annotations that a native chart would lose. When the client must edit the data inside PowerPoint, provide `data-pptx-chart` with the exact series, categories, colors and labels, and budget the time to restyle the native chart. Do not turn complex scientific charts (error bars, custom marks, multi-panel compositions) into native charts just because the series type is supported.

`--native-charts` is an opt-in convenience for simple bar/line/pie charts. Treat its output as a draft: native charts use PowerPoint's layout and font metrics, not the HTML chart's.

### Fonts and math

- Map variable font families to their installed names (`Inter Variable` → `Inter`, `Newsreader Variable` → `Newsreader`).
- Decide the East Asian font before export. `--ea-sans` and `--ea-serif` default to PingFang SC / Songti SC on macOS and Microsoft YaHei / SimSun elsewhere. Do not leave CJK to PowerPoint's theme fallback.
- Install the deck's fonts on the machine that will open the `.pptx`, and on any machine used for visual QA. A missing display font changes line breaks, title widths and table fits. If the font cannot be licensed or installed, choose a documented substitute before design, not after export.
- Formulas rendered by KaTeX (`.math`) export as per-formula figures. Keep the LaTeX source in the slide notes or `data-pptx-notes`, and state that the formula is an image, not an equation object.
- Speaker notes travel through `SlideMeta.notes`. Confirm they appear in the generated notes slides; the report warns if a requested note has no relationship.

## Workflow

### 1. Freeze the export contract

Write the decisions into the work plan before any layout:

- artifact mode and slide size;
- pages that must be native, pages that may be figures, pages that cannot be represented;
- target fonts and CJK fallback;
- format of data graphics (figure or native chart spec);
- static state for interactive or animated slides;
- visual QA machine and available renderer.

### 2. Design and build the deck with the OpenSci pipeline

Route through `presentation-director` and the specialist skills as usual. The export does not justify skipping content analysis, art direction, layout or visual QA. Build the representative page first; include the annotations and export-safe structure from the start.

### 3. Export

```bash
npm run dev
npm run export:pptx -- \
  --url http://127.0.0.1:5173/examples/<deck>/ \
  --out qa/pptx/<deck>.pptx
```

The exporter appends `?print=1&export=1`, waits for fonts, images and charts, hides the print toolbar, measures the DOM, and writes:

- the `.pptx`;
- `<out>.report.json` with per-slide fidelity, warnings, console errors and verification.

Useful options:

```bash
--page-selector ".deck-print__page"
--ea-sans "PingFang SC" --ea-serif "Songti SC"
--native-charts                 # opt-in native charts for simple ECharts
--keep-figures qa/pptx/figures  # keep per-figure PNGs for review
--no-verify                     # only when the report will be checked later
```

### 4. Read the report before opening PowerPoint

The report is the export's evidence, not a decoration. Check:

- text parity per slide (native text must be at least 90% of the extracted characters);
- full-slide pictures with little text (the screenshot anti-pattern);
- external image relationships (images must be embedded);
- missing notes relationships;
- warnings: pseudo-element backgrounds, clip-path, blend modes, filters, skipped SVGs, failed figures, font substitution.
- `summary.rasterFigures` and per-slide figure reasons. Every figure is a deliberate tradeoff.

Fix at the source. Never patch the `.pptx` by hand and call it done; the next export overwrites it.

### 5. Visual QA against the HTML

Open the `.pptx` in the real PowerPoint build the audience will use, and in a second renderer when available. Capture every slide and compare it with the HTML print screenshots.

Check specifically:

- titles and section labels do not wrap differently;
- text does not overflow its box or collide with adjacent elements;
- CJK glyphs render, not tofu or fallback boxes;
- table and chart labels fit;
- backgrounds, panels and rules are present and in the right stacking order;
- speaker notes, alt text and reading order survive;
- no slide is a full-page picture.

LibreOffice on macOS needs the CJK font directories exposed before it can render Chinese correctly:

```bash
cat > /tmp/fonts.conf <<'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>/System/Library/Fonts</dir>
  <dir>/System/Library/Fonts/Supplemental</dir>
  <cachedir>/tmp/fontcache</cachedir>
</fontconfig>
EOF
FONTCONFIG_FILE=/tmp/fonts.conf soffice --headless --convert-to pdf --outdir qa/pptx/render qa/pptx/<deck>.pptx
```

Rendering is QA only. The rendered PDF or PNG is never the deliverable and never embedded as a slide.

### 6. Iterate at the source

For each visual defect, classify the cause before changing anything:

- **Font substitution** → install the font or switch the design's type system.
- **Text wrap/overflow** → widen or reflow the source element; do not shrink the whole slide.
- **Missing background/panel** → convert the pseudo-element or clip-path composition to real elements.
- **Blurry or miscolored figure** → rebuild the chart/asset at the right size or provide a native chart spec.
- **Missing content** → check the annotation or the print state; never mask it with a screenshot.

Re-export and re-run both the report and the visual comparison. Round 2 must confirm that no passing slide regressed.

### 7. Deliver

Ship the `.pptx`, the report, a PDF preview, the font list and the source deck URL together. State the static-state limitations. A handoff is complete only when a non-author can open the file, edit the text, and see the same argument.

## Quality bar

- No full-slide raster; every slide has native text where the HTML has text.
- Text parity ≥ 90% on every slide with meaningful copy.
- Every image is embedded; no external image relationships.
- Every figure is listed with a reason and a source page; charts that must be editable carry a native chart spec.
- Native shapes preserve the panel/background structure; no missing large colour fields.
- CJK renders with the chosen East Asian font on the target machine.
- Notes survive if requested.
- A visual comparison round is recorded; `NOT_RUN` is not a pass.
- The report verdict is `PASS` or `CONDITIONAL_PASS`; `FAIL` blocks delivery; `INSUFFICIENT_EVIDENCE` (verify exit 2) is not a pass.

## Anti-patterns

- Screenshotting each slide and calling it a `.pptx`.
- Printing the HTML to PDF and placing each page as a picture.
- Using `data-pptx="figure"` on a whole slide to avoid a layout problem.
- Turning error-bar/custom-annotation charts into generic native charts.
- Claiming motion, 3D, hover states or live controls survived.
- Shipping before installing the deck's fonts on the target machine.
- Hand-editing the `.pptx` as the source of truth.
- Ignoring `CONDITIONAL_PASS` warnings without recording why.

## Stop conditions

Stop and report when:

- PowerPoint is not actually required;
- the target machine, PowerPoint version or font set is unknown and the user will not decide;
- the deck depends on web-only interactions or 3D that cannot be represented statically, and the user has not agreed to a static fallback;
- the report returns `FAIL` after two fix rounds with no new hypothesis;
- visual QA cannot be run on a machine with the target fonts.

Do not lower the verification bar to finish.

## Reference loading

- `references/pptx-export/README.md` — annotation and chart spec formats, CSS-to-PPTX mapping, report schema, font policy, QA commands and troubleshooting.
- `scripts/export-pptx.mjs` — the exporter; its report is the source of truth for per-slide fidelity.
- `references/acqas/` — compliance and evidence rules; the export report belongs in the work's evidence set.
- `deployment-delivery` — PDF, offline and presenter-day delivery.

## Output format

```
PPTX: <path>
SOURCE: <deck URL>
NATIVE: <N> text frames / <N> shapes / <N> images / <N> native charts
FIGURES: <N> (chart | svg | math | element) on pages <ids>
APPROXIMATED: <clip-path, pseudo-element panels, gradient stacks, ...>
OMITTED: <blended SVGs, web-only controls, ...>
FONTS: <Latin + East Asian; installed on target: yes/no/unknown>
VERIFY: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
VISUAL QA: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
NOT VERIFIED: <motion, 3D, editing in PowerPoint, ...>
NEXT: <smallest fix or decision>
```
