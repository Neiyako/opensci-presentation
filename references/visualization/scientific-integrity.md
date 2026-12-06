# Scientific Integrity for Presentation Visuals

A beautiful chart that misstates evidence is a defect, not a design choice. This checklist applies to every research, engineering, and product-data slide.

## 1. Data provenance

- Record for every dataset: source, collection date, instrument/method, sample size, processing steps, license, and contact.
- Synthetic, simulated, or illustrative data must be labeled **on the slide**, not only in a footnote: `Synthetic data for demonstration — not measurements`.
- Never present a design target as a measured result, a simulation as an experiment, or a pilot as a validated outcome.
- If a number is rounded or normalized, state the rounding/normalization in the caption or notes.
- Do not invent citations, DOIs, institutional names, or "preliminary results" that do not exist.

## 2. Axes and scales

- Label both axes with quantity and unit: `Temperature (°C)`, not `Temp`.
- Bars start at zero. Lines may use a non-zero baseline only when the caption says so and the truncation does not exaggerate the effect.
- Logarithmic axes must be labeled `log₁₀` and have sensible ticks; never use a log axis to hide a zero or negative value.
- Do not change axis limits between slides in a comparison; if you must, show the old range as a ghost frame and say why.
- Time axes must be ordered and timezone-labeled; uneven sampling should be visible (points, not a smooth line).

## 3. Uncertainty and replication

- Show uncertainty: error bars, confidence bands, SD/SEM (state which), IQR, or credible intervals.
- State `n` per group, and whether it is biological/technical replicates.
- Do not draw a single run as a trend; show individual points when n < 20.
- Do not imply significance from non-overlapping error bars alone; report the test if claiming significance.
- Avoid "significant" as a visual adjective unless a statistical test was performed and reported.
- For modeled data, state model form and assumptions; distinguish fitted values from observations.

## 4. Statistical claims

- Report the test, statistic, df, p-value (or effect size + interval), and correction for multiple comparisons where relevant.
- Correlation ≠ causation. Use "associated with" unless the design supports causal inference.
- Percentages need denominators. "78% improvement" needs the base value and the metric definition.
- Averages hide distributions; show the distribution when the claim is about variability or tails.
- Do not rank groups on a composite index unless weights are disclosed.

## 5. Visual encoding integrity

- Bar length/position is proportional to value; no 3D perspective, shadows, or decorative scaling.
- Bubble area ∝ value (radius ∝ √value); include a size legend.
- Color is never the only encoding of a category; pair with labels, shape, or pattern.
- Sequential data uses a sequential palette; diverging data uses a symmetric diverging palette with a meaningful midpoint; avoid rainbow for ordered quantities.
- Check palettes in grayscale and with deuteranopia/protanopia simulation; target contrast ≥ 3:1 for graphical marks and ≥ 4.5:1 for text.
- Do not use red/green as the sole contrast pair; add icons or labels.
- Avoid dual y-axes unless unavoidable; if used, color-code axes and state that the scales are independent.

## 6. Images and microscopy

- No selective cropping, cloning, erasing, or intensity adjustment that changes interpretation. Adjustments must be applied uniformly and disclosed.
- Keep scale bars and state magnification; never remove a scale bar to improve composition.
- Do not use a stock image as if it were your own experiment. Label illustrative images.
- For medical/biological images, avoid identifying features; obtain consent where required.
- Generative or synthesized imagery must be labeled and never used as evidence.

## 7. Maps and spatial data

- State projection, resolution, and classification method (quantile, equal interval, natural breaks).
- Choropleths of rates need population denominators; small-population regions can dominate the color scale.
- Do not imply precision beyond the data resolution; show the sampling grid for interpolated surfaces.
- 3D terrain must label vertical exaggeration.
- Borders and place names must use neutral, accurate naming; do not redraw disputed boundaries casually.

## 8. Demo vs professional mode

- **Professional mode**: full axes, units, n, uncertainty, source, methods note. For a defense, paper figure, or expert audience.
- **Demo/presentation mode**: larger type, fewer ticks, one highlighted series, one annotation. The underlying data and axes remain truthful; hidden detail must be reachable (notes, appendix slide, or interaction).
- Hiding a caveat for visual clarity is allowed only if it is available on demand and does not change the conclusion.

## 9. Chart-to-claim audit

For each data slide, write the claim as a sentence, then verify:

1. Does the chart encode exactly the variables in the claim?
2. Are the comparison groups and time window the same as the claim?
3. Is the effect size visible, or only a color/label?
4. Would a skeptical reviewer reach the same conclusion from the chart alone?
5. Is any contradictory data omitted? If so, is the omission disclosed?
6. Does the caption separate observation from interpretation?

If any answer is no, fix the chart or weaken the claim.

## 10. Presentation-specific risks

- Projected contrast: light gray lines and thin fonts disappear on projectors. Test at 1280×720 and from 3 m away.
- Animation can hide the final value; always end on a readable static state.
- Interactivity can hide data from a passive audience; the default state must carry the main claim.
- Speaker notes are not a license to make claims the slide contradicts.
- A "synthetic data" label must be visible in presentation mode, not buried in an appendix.

## 11. Red flags

- A chart with no units, no n, and no source.
- A truncated bar axis.
- A rainbow heatmap used for a ranked quantity.
- A 3D pie chart.
- Error bars with no definition.
- A p-value with no test.
- A map with no projection or classification note.
- An image with no scale bar or provenance.
- A result that changed between the abstract and the slide.
- A demo dataset presented as real.

## 12. Minimum evidence block

Every research slide carries, in small type: `Source · n · method · date`. If the audience cannot see it at projection size, put it in the notes and add a short source line on the slide. `NOT_RUN` is not `PASS`: if a check was skipped, say so in the QA report.
