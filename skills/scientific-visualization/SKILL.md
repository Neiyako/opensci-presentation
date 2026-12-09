---
name: scientific-visualization
description: Engineers truthful, presentation-grade scientific charts and spatial visualizations, including chart selection, statistical integrity, multi-panel figures, scientific color, maps, and interactive data exploration. Use for research data, experiments, and technical evidence. Triggers: "科研图表", "数据可视化", "论文配图", "统计图", "地图", "误差棒", "scientific figure", "multi-panel chart", "data integrity", "interactive chart". Not for marketing infographics (use infographic-design) or non-data system diagrams (use diagram-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Scientific Visualization

## Role

Make research evidence legible and explorable without distorting it. Choose the right visual encoding, preserve statistical meaning, and provide both a rigorous professional mode and a focused presentation mode. Never let visual drama change the data.

## When to invoke

- A deck contains experimental results, measurements, model outputs, spatial data, or uncertainty.
- A chart must be readable on a projector without losing scientific validity.
- A figure needs multi-panel composition, annotation, or interaction.
- Data provenance or integrity is in question.

## Inputs

- Data files, units, sample sizes, uncertainty definitions, and preprocessing notes.
- The scientific claim the figure must support.
- Audience expertise and the level of statistical detail they need.
- Output format: live web, static export, or both.
- Color and type tokens.

## Workflow

1. Audit the data before drawing: row counts, missing values, units, duplicates, outliers, transformations, and the definition of error bars. Record any cleaning step. If the data is synthetic or illustrative, label it explicitly in the chart subtitle, the slide, and the source line.
2. Select the encoding from the question:
   - Distribution: histogram, violin, box, strip, ECDF.
   - Relationship: scatter, bubble, correlation matrix, regression with interval.
   - Comparison: dot plot, grouped bar, slope chart.
   - Time: line, area with uncertainty band, event-annotated timeline.
   - Composition: stacked bar, treemap, Sankey.
   - Spatial: projected map, raster, contour, terrain, point cloud.
   - Multivariate: small multiples first, radar only for a small number of comparable profiles.
3. Choose the tool by output and interactivity, not by habit: ECharts for fast interactive web charts, D3 for custom encodings, Plotly for exploratory scientific plots, Observable Plot/Vega-Lite for declarative statistical graphics, Matplotlib/Seaborn for publication export, Three.js/Deck.gl for 3D and large spatial data, Leaflet/MapLibre for geographic maps.
4. Set axes honestly. Start at zero for bar length and area encodings. If a line chart uses a non-zero baseline to show variation, say so. Never truncate an axis silently. Use consistent scales across panels that invite comparison.
5. Show uncertainty. Define whether error bars are SD, SEM, CI, or range in the caption. Do not imply significance with overlap or color alone; annotate tests only when the analysis supports them.
6. Use color correctly: sequential for ordered magnitude, diverging for signed deviation around a meaningful midpoint, categorical for unordered groups. Keep scales consistent across panels. Check color-vision deficiency and grayscale.
7. Build the presentation mode: larger type, fewer gridlines, direct labels, highlighted series, one annotated takeaway, and a source line. Keep a professional mode with full legend, all panels, and detailed ticks available on demand.
8. Design interaction only when it aids understanding: hover values, series toggles, parameter sliders with a reset, zoom/pan on maps, brushing across panels. Provide keyboard access and a visible state. Never animate data in a way that implies change over time when the axis is categorical.
9. Compose multi-panel figures with explicit labels A, B, C, shared scales where appropriate, and a single caption that explains the whole. Panels must align on a grid.
10. Verify rendered output: no clipped labels, no misleading smoothing, no missing units, no legend collision, no data hidden behind annotations. Check the chart at the actual presentation resolution.

## Decision rules

- The chart must answer one question. If it answers three, split it.
- Prefer position and length encodings over angle, area, and volume.
- Pie charts only for part-to-whole with <= 4 slices and a clear largest slice; never 3D.
- Dual axes are forbidden unless the relationship between the two measures is the point, and both axes are explicitly labeled.
- Smoothing must be labeled; never interpolate beyond the data range.
- Maps require a projection, scale bar, north arrow where relevant, and source. Schematic maps must say "schematic".
- Interactive controls must not obscure the default insight; the initial state must already tell the story.
- Any synthetic or demo dataset must be labeled in visible text, not only in code comments.
- Exported figures keep vector quality when possible; raster exports must be at least 1.5× display size (2× recommended).

## Quality bar

- Data provenance, units, sample size, and uncertainty are traceable from the slide.
- No silent axis truncation, no misleading area scaling, no unlabeled smoothing.
- Chart type matches the statistical question and the data type.
- Series are distinguishable without color and readable in grayscale.
- Presentation mode is legible at 1366x768; professional mode is complete.
- Interactive charts work with mouse and keyboard and have a reset.
- Synthetic data is visibly labeled as synthetic.
- Source line includes dataset, date, and transformation where relevant.

## Anti-patterns

- A flashy 3D chart that makes values impossible to compare.
- Error bars with no definition.
- Rainbow sequential scales.
- Animating bars to "race" when the underlying time axis is not real.
- Hiding the baseline to exaggerate a change.
- A dashboard with twelve charts and no takeaway.
- Using a map without projection or source.
- Presenting synthetic demo data as experimental evidence.
- Interactive controls that reset or obscure the main finding.

## Reference loading

- `references/visualization/` for chart cases, tool choice, and scientific color rules.
- `references/color-palettes/` for sequential, diverging, and categorical series.
- `references/design-principles/` for hierarchy and small multiples.
- `references/frontend-engineering/` for chart lifecycle, resize, and performance.

## Hand-off

Return to `presentation-director`: chart specifications, data provenance, integrity notes, professional/presentation modes, interaction map, and rendered evidence. Pass layout slots to `layout-engine`; pass annotations and explanatory framing to `infographic-design`; pass implementation details to `frontend-engineering`.

## ACQAS compliance

Every number must trace to the source ledger or be labelled synthetic on the artifact. A chart counts as verified only when it renders in the browser, its interaction (filter, hover, range) changes state, and the critic signs its reading path. Fabricated data, unlabelled simulation, or a chart that exists only in source is a critical finding; the gate blocks release.
