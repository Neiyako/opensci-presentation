---
name: infographic-design
description: Designs explanatory information graphics that make one claim legible at presentation distance: big numbers, annotated diagrams, process graphics, comparison panels, and data callouts with honest units and sources. Use when content needs a designed explanatory visual rather than a standard chart. Triggers: "信息图", "信息图表", "大数字", "数据展示", "对比图", "流程可视化", "infographic", "big number slide", "annotated diagram", "make this data understandable". Not for statistical chart engineering (use scientific-visualization) or system diagrams (use diagram-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Infographic Design

## Role

Turn a paragraph of explanation into a visual argument that can be read in five seconds and understood in thirty. An infographic is not a decorated number; it is a claim, its evidence, and the reader's path through that evidence.

## When to invoke

- A slide must communicate a comparison, magnitude, process, or causal chain.
- The content is a dense paragraph that would fail as bullet points.
- A standard chart exists but the audience needs the takeaway, not the raw plot.
- A big-number or milestone slide risks becoming empty decoration.

## Inputs

- The single claim the graphic must support.
- Underlying numbers, units, sources, and uncertainty.
- Audience expertise and viewing distance.
- Slide composition slot and available area.
- Color, type, and density tokens.

## Workflow

1. Write the claim as a sentence with a verb and a number. "Inspection downtime falls 38% after predictive routing" is a claim; "Downtime" is a label. The graphic must make that sentence self-evident.
2. Choose the explanatory form from the relationship, not from fashion:
   - Magnitude: scaled bar, proportional area, or big number with a reference.
   - Comparison: paired bars, dot plot, or a two-panel contrast.
   - Process: numbered sequence with a visible flow.
   - Composition: stacked bar, treemap, or nested unit diagram.
   - Distribution: strip plot, histogram, or dot cloud.
   - Change over time: line with annotated inflection points.
   - Hierarchy: layered diagram or tree.
3. Build a reading path. Establish an entry point (headline or largest number), a second stop (the evidence), and a third stop (source or caveat). Place them along a deliberate Z, F, or vertical path.
4. Design the annotation layer. Every annotation must add interpretation: threshold, baseline, comparison, or consequence. Remove annotations that merely repeat the axis.
5. Format numbers honestly: consistent decimals, thousands separators, units on first and last occurrence, explicit time basis, and a clear baseline for percentages. Never use a truncated axis without labeling the truncation.
6. Use scale truthfully. If area or radius encodes magnitude, scale area, not radius; if a pictogram repeats, repeat whole units and show the remainder. Label any stylized scale as illustrative.
7. Establish hierarchy with size, position, and color in that order. Do not rely on color alone. The most important number should be the largest element or the first fixation, not the most saturated.
8. Design progressive reveal when the graphic is complex: first the claim, then the comparison, then the annotation, then the caveat. Each step must stand alone.
9. Add the source line and, where relevant, the sample size and date. A source line is part of the design, not a footnote afterthought.
10. Test at 1600x900 and 1366x768. Check that the claim is readable in three seconds from a screenshot and that no label collides with data.

## Decision rules

- One infographic, one claim. Split compound claims into separate slides or a deliberate multi-panel sequence.
- Maximum seven primary elements before grouping is required.
- Big numbers need a comparison, a unit, and a time basis; otherwise they are decoration.
- Use direct labels instead of legends whenever the series count is <= 4.
- Percentages need the base. "38% faster" needs "than the previous routing model" in the same visual field.
- Illustrative diagrams must say "schematic" or "not to scale" when scale is not literal.
- Prefer horizontal bars for ranked categories; vertical bars for time-adjacent categories.
- Do not use 3D pie charts, extruded bars, or shadows that distort magnitude.
- If the data is too uncertain for a precise form, show a range or a scenario band.

## Quality bar

- The claim can be restated by a viewer after a five-second look.
- Numbers, units, baselines, and dates are internally consistent and traceable.
- No label overlaps, clipping, or ambiguous leader lines at target resolutions.
- Color is not the only encoding for category or state.
- Source and caveat are legible, not hidden in 8 px text.
- The graphic survives grayscale and color-vision simulation.
- The visual form matches the relationship in the data.

## Anti-patterns

- A giant number with no comparison, unit, or source.
- Icon grids used to represent quantities inaccurately.
- Rainbow palettes on ordered data.
- Decorative arrows that imply a process the content does not support.
- Truncated axes used to exaggerate a difference.
- Dense infographics with no reading path.
- Tiny source lines that cannot be read from the audience.
- Turning every slide into a dashboard.

## Reference loading

- `references/visualization/` for chart and infographic case studies.
- `references/design-principles/` for hierarchy, reading paths, and Gestalt grouping.
- `references/layout-patterns/` for data-dominant and comparison compositions.
- `references/color-palettes/` for categorical and sequential series colors.

## Hand-off

Return to `presentation-director`: the claim, chosen form, reading path, annotation plan, data sources, and a screenshot at presentation size. Pass the chart specification to `scientific-visualization` when statistical rigor is required; pass structural relationships to `diagram-engineering`.
