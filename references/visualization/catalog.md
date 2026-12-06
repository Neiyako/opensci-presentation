# Visualization Catalog — 20 Chart Cases

Encoding rules: position > length > angle > area > color. Never encode a quantitative value by area alone unless no alternative, and never by color hue alone. Every chart needs a title that states the claim, axes with units, a source line, and a caption when projected.

Recommended defaults: ECharts for standard interactive charts and multi-panel dashboards; D3 for bespoke marks and linked views; Observable Plot/Vega-Lite for fast exploratory or declarative charts; Plotly when Python-side authoring/export matters; Three.js/Deck.gl/MapLibre for 3D/geospatial. See `tool-selection.md`.

---

## 1. Line (single series, time)

- **Data shape**: ordered `{t, y}` with regular or irregular intervals.
- **Use**: trend over time; **avoid** for unordered categories.
- **Encoding**: x = time (never reordered), y = value, zero baseline optional for index data but shown if truncated.
- **Interaction**: crosshair + tooltip; optional range highlight; no 3D.
- **Library**: ECharts line; D3 for custom annotations.
- **Demo vs professional**: demo = fewer ticks, larger labels, one annotation; pro = full ticks, uncertainty band, source notes.
- **Integrity**: state units, time zone, smoothing method; don't connect across missing data without a dashed gap.
- **Check**: compare against source values at 3 points.

## 2. Multi-line

- **Data shape**: `{t, series, y}` with shared x.
- **Use**: compare 2–6 series; **avoid** > 8 series or overlapping noise.
- **Encoding**: color + direct labels at line ends; line style only for secondary distinction.
- **Interaction**: hover focuses one series, others dim to 35%; legend toggles; never reorder x.
- **Library**: ECharts; D3 for end-label collision handling.
- **Demo vs professional**: demo = highlight one series + gray others; pro = all series + confidence bands.
- **Integrity**: consistent scale; don't cherry-pick a time window without labeling it.
- **Check**: colorblind simulation; direct labels readable at projection size.

## 3. Bar (single series)

- **Data shape**: `{category, value}`.
- **Use**: compare magnitudes across categories; **avoid** for parts of a whole.
- **Encoding**: length from zero; horizontal for long labels; sort by value unless categories have a natural order.
- **Interaction**: hover value; click to drill down if hierarchy exists.
- **Library**: ECharts bar; CSS bars for simple editorial layouts.
- **Demo vs professional**: demo = 5–7 bars max; pro = error bars and n.
- **Integrity**: zero baseline mandatory; no 3D bars; no gradient that implies a second variable.
- **Check**: axis starts at zero; labels don't truncate.

## 4. Grouped Bar

- **Data shape**: `{category, group, value}`.
- **Use**: compare groups within categories (≤ 4 groups); **avoid** > 5 groups.
- **Encoding**: position within category + color for group; consistent group order; legend.
- **Interaction**: highlight a group across categories; toggle groups.
- **Library**: ECharts; D3 for custom error bars.
- **Demo vs professional**: demo = 2 groups + one callout; pro = all groups + uncertainty.
- **Integrity**: same scale across groups; state whether bars are means, totals, or rates.
- **Check**: group order identical in every panel.

## 5. Stacked / 100% Stacked Bar

- **Data shape**: `{category, part, value}` summing to total.
- **Use**: composition over categories; 100% only when the total is irrelevant.
- **Encoding**: order parts by magnitude or semantics; direct labels inside segments when wide enough.
- **Interaction**: hover a segment shows value + share; toggle parts.
- **Library**: ECharts stacked bar.
- **Demo vs professional**: demo = 3 parts max; pro = all parts + total labels.
- **Integrity**: totals must equal the sum; don't compare 100% stacks with different denominators without saying so.
- **Check**: segment sums match source totals.

## 6. Scatter + Fit

- **Data shape**: `{x, y, group?, weight?}`.
- **Use**: relationship, clusters, outliers; **avoid** for time-ordered stories (use line).
- **Encoding**: position; color for group; size only for a third quantitative variable if labeled.
- **Interaction**: brush to select; show fit line/equation; hover shows point identity.
- **Library**: ECharts scatter + regression line; D3 for brushing.
- **Demo vs professional**: demo = fewer points + one annotated outlier; pro = all points + CI band + n.
- **Integrity**: report fit method, R², n; don't imply causation; show axes without jitter.
- **Check**: fit computed from displayed data, not pre-baked mismatched values.

## 7. Bubble

- **Data shape**: `{x, y, size, category}`.
- **Use**: three variables where size is meaningful; **avoid** when size is a rate or percentage.
- **Encoding**: area ∝ value (radius ∝ √value); include a size legend.
- **Interaction**: hover details; filter by category.
- **Library**: ECharts scatter with `symbolSize`.
- **Demo vs professional**: demo = 15–30 bubbles; pro = full set + labels for extremes.
- **Integrity**: state size scaling; overlapping bubbles need opacity and ordering.
- **Check**: legend sizes match encoded values.

## 8. Boxplot

- **Data shape**: raw values per group, or precomputed quartiles.
- **Use**: distribution comparison across few groups; **avoid** hiding n.
- **Encoding**: box = IQR, line = median, whiskers = 1.5×IQR (state rule), outliers as points.
- **Interaction**: toggle raw points; hover quartiles.
- **Library**: ECharts boxplot; D3 for custom.
- **Demo vs professional**: demo = 3–5 groups; pro = all groups + n + outlier policy.
- **Integrity**: don't replace a distribution with mean±SD silently; state whisker rule.
- **Check**: median line visible; n printed.

## 9. Violin

- **Data shape**: raw values per group.
- **Use**: distribution shape/multimodality; **avoid** with tiny n (< 15) unless shown as points.
- **Encoding**: density width + inner boxplot or median point; shared y-scale.
- **Interaction**: toggle points; hover group stats.
- **Library**: D3/Plotly/ECharts custom series; Plotly has native violin.
- **Demo vs professional**: demo = 3 groups; pro = all groups + n + bandwidth.
- **Integrity**: state kernel/bandwidth; don't compare different bandwidths visually.
- **Check**: density width doesn't imply count when groups have different n without normalization note.

## 10. Heatmap

- **Data shape**: matrix `{row, col, value}`.
- **Use**: patterns in 2D categorical grids, correlation-like tables; **avoid** for precise lookup of many values.
- **Encoding**: sequential palette for magnitude, diverging only with a meaningful midpoint; print values if ≤ 8×8.
- **Interaction**: hover cell; click row/col to highlight; optional zoom.
- **Library**: ECharts heatmap; D3 for custom.
- **Demo vs professional**: demo = larger cells, fewer categories; pro = full matrix + values + clustering order.
- **Integrity**: color scale legend with units; don't use rainbow for ordered data.
- **Check**: colorblind simulation; missing data explicitly gray.

## 11. Contour / Isolines

- **Data shape**: gridded field `{x, y, z}` or triangulated samples.
- **Use**: continuous fields (pressure, temperature, elevation); **avoid** for sparse irregular data without interpolation note.
- **Encoding**: isolines + labels; sequential fill; interval stated.
- **Interaction**: hover value; toggle labels/fill; cross-section.
- **Library**: D3 contour; ECharts heatmap/contour via custom; Plotly contour.
- **Demo vs professional**: demo = 5–7 levels; pro = full levels + interpolation method + source grid.
- **Integrity**: state interpolation and units; don't imply measurements between samples.
- **Check**: contour values match legend; closed loops labeled.

## 12. Radar

- **Data shape**: `{entity, axis, value}` normalized per axis.
- **Use**: profile comparison across 5–8 axes; **avoid** for ranking or precise values.
- **Encoding**: shared axis order and scale; ≤ 4 entities; fill opacity 15–25%.
- **Interaction**: toggle entities; hover axis value.
- **Library**: ECharts radar.
- **Demo vs professional**: demo = 2 entities; pro = 3–4 + normalization note.
- **Integrity**: normalization method must be stated; axes must be comparable.
- **Check**: axis order identical for all entities; no misleading area fill.

## 13. Sankey

- **Data shape**: directed weighted flows `{source, target, value}`.
- **Use**: energy/material/attention flows; **avoid** for cyclic graphs (use network).
- **Encoding**: width ∝ value; node order by stage; labels outside.
- **Interaction**: hover highlights path; click node to isolate.
- **Library**: ECharts sankey; D3-sankey.
- **Demo vs professional**: demo = ≤ 15 nodes; pro = full + loss nodes + units.
- **Integrity**: mass balance must reconcile; don't hide losses.
- **Check**: sum in ≈ sum out per stage, or loss nodes shown.

## 14. Network

- **Data shape**: `{nodes, edges}` with optional weights.
- **Use**: topology/relationships; **avoid** for > 100 nodes in a presentation.
- **Encoding**: node size by degree/importance; color by category; edge width by weight; labels for key nodes only.
- **Interaction**: hover/select neighbors; drag optional; filter by category; freeze layout after settle.
- **Library**: D3 force (precomputed), ECharts graph, Cytoscape for large.
- **Demo vs professional**: demo = curated subgraph; pro = full graph + filters + degree legend.
- **Integrity**: state whether layout is force-directed and non-deterministic; don't imply direction without arrows.
- **Check**: no overlapping labels at rest; selected node details available.

## 15. Correlation Matrix

- **Data shape**: square matrix of coefficients.
- **Use**: pairwise relationships; **avoid** for causal claims.
- **Encoding**: diverging palette with 0 midpoint (−1..1); values printed; order by clustering or semantics.
- **Interaction**: hover pair; click to scatterplot.
- **Library**: ECharts heatmap; D3.
- **Demo vs professional**: demo = 5–6 variables; pro = full + significance marks + n.
- **Integrity**: state correlation type (Pearson/Spearman); significance and multiple comparisons caveat.
- **Check**: diagonal = 1; scale symmetric; colorblind-safe.

## 16. Small Multiples

- **Data shape**: panel key + shared x/y.
- **Use**: compare many series without overlay; **avoid** when precise cross-panel comparison is needed.
- **Encoding**: identical axes/scale; panel titles; one shared legend.
- **Interaction**: hover sync across panels; click to enlarge.
- **Library**: ECharts grid array; D3; Observable Plot facet.
- **Demo vs professional**: demo = 4–6 panels; pro = full + shared brushing.
- **Integrity**: never vary axis scales between panels without explicit labels.
- **Check**: axes identical or clearly labeled as independent.

## 17. Map / Choropleth

- **Data shape**: GeoJSON boundaries + region values, or point data.
- **Use**: geographic pattern; **avoid** choropleth for rates with small denominators without caveats.
- **Encoding**: sequential/diverging classes; boundaries; legend with units; projection stated.
- **Interaction**: hover region; zoom/pan; click drill-down; toggle labels.
- **Library**: MapLibre/Leaflet for tile maps; ECharts geo for simple; D3-geo for editorial.
- **Demo vs professional**: demo = one variable + 5 classes; pro = classification method + source + missing data.
- **Integrity**: classification method (quantile/equal interval) changes the story; state it; don't use area to imply population.
- **Check**: projection and classification noted; missing regions gray.

## 18. Raster / DEM

- **Data shape**: gridded raster (elevation, satellite band, scalar field).
- **Use**: terrain, continuous spatial fields; **avoid** for sparse point data.
- **Encoding**: elevation ramp + hillshade; contour overlay optional; scale bar and north arrow.
- **Interaction**: pan/zoom; toggle hillshade/contours; inspect value.
- **Library**: Leaflet/MapLibre raster tiles; Three.js for 3D terrain; Deck.gl for large rasters.
- **Demo vs professional**: demo = one view + 2 overlays; pro = full controls + resolution/source.
- **Integrity**: state resolution, vertical exaggeration, and no-data value.
- **Check**: 3D vertical exaggeration labeled; scale bar correct.

## 19. Time-Series Animation

- **Data shape**: frames of `{t, values}`.
- **Use**: change over time where motion reveals a pattern; **avoid** as the only way to read values.
- **Encoding**: fixed axes across frames; visible date; trails optional.
- **Interaction**: play/pause, scrub, speed; final frame accessible.
- **Library**: D3 transition; ECharts `setOption`; Three.js for spatial data.
- **Demo vs professional**: demo = 1–2 series, 10–20 s loop; pro = scrubber + all series.
- **Integrity**: axes must not rescale per frame; paused frame must show values.
- **Check**: reduced motion shows final frame + a small-multiple fallback.

## 20. Linked Multi-Panel

- **Data shape**: shared records across 2–4 views.
- **Use**: let one selection explain another (map + scatter + table); **avoid** more than 4 panels on a projected slide.
- **Encoding**: consistent color keys; shared selection; one active panel at a time.
- **Interaction**: brush/hover in one view updates all; clear selection.
- **Library**: D3 shared store; ECharts `connect`; Observable Plot + Inputs.
- **Demo vs professional**: demo = 2 panels; pro = 3–4 + filters + table.
- **Integrity**: highlight must map by stable IDs; selections must not silently filter the underlying data.
- **Check**: selection clears; panels stay synchronized after resize.

---

## Chart quality gates

1. Title states the finding, not the chart type.
2. Axis units and scale (linear/log) are visible.
3. Zero baseline present for bars; truncation labeled for lines.
4. Color palette passes grayscale and deuteranopia simulation.
5. Legend/annotation legible at 1600×900 and 1280×720.
6. Source and n are present for research data.
7. Demo data labeled "synthetic/demo" wherever it appears.
8. Static final state readable without motion or interaction.
9. No chart junk: 3D pies, shadows, gradients on data marks, redundant gridlines.
10. Chart-to-claim audit: the stated conclusion is actually supported by the encoded data.
