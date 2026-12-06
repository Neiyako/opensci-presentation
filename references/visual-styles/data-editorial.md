# Data Editorial

Charts are the protagonist. This style treats data visualization as editorial storytelling: one hero chart per slide, direct annotation, restrained color, and a headline that states the finding.

## Signature traits

- One dominant chart occupying 50–75% of the slide.
- The headline is the finding, not the chart title.
- Direct labels on series instead of legends where possible.
- Annotations with leader lines marking the exact data event.
- Muted base series; one highlighted series in a signal color.
- Minimal gridlines, no chart junk, no 3D, no shadows.
- Source and conditions in a small caption.

## Palette strategy

- ground `#F7F6F2`; plot background `#FFFFFF`
- ink `#15181A`; muted `#6B7378`
- series base `#9AA6AC`; highlight `#C9793C` (ochre)
- additional categorical: `#2F6F8F`, `#6B8F4E`, `#9B5A7A`, `#D4B13F`, `#4F6D7A`
- annotation `#A33A2A`; grid `#E3E4E0`
- dark variant ground `#111619`, plot `#161D21`, text `#E8ECEA`, highlight `#E9A15B`
- avoid: rainbow categorical palettes, gradient fills under lines unless area is meaningful

## Type strategy

- Display: Source Serif 4 or Fraunces for the finding headline; alternatively a strong grotesque.
- Text/labels: Inter or IBM Plex Sans.
- Numbers: tabular figures, mono optional for exact values.
- CJK: "Source Han Serif SC"/"Noto Serif SC" display; "Source Han Sans SC"/"PingFang SC" body.
- Headline 54–80 px; chart title 24–30 px; axis 14–16 px; annotation 16–20 px; caption 14–16 px.

## Composition grammar

- Headline top-left or top-center, max 2 lines.
- Chart below, aligned to a 12-column grid, with the y-axis label horizontal at top-left.
- Annotation column on the right or inline at the data point.
- A single "so what" line below the chart, 20–24 px, optional.
- When two charts are needed, use a 60/40 split with a clear primary.
- Never center a chart purely for symmetry; anchor it to the text axis.

## Imagery / graphic language

- Vector charts rendered at native resolution.
- Lines 2–2.5 px; markers 6–8 px; axes 1 px.
- Highlight the finding with color + annotation + thickened line, not color alone.
- Use small multiples for comparison; share scales.
- Maps use a single accent for the region of interest and neutral gray elsewhere.

## Motion language

- Chart build: axes (150 ms) → base series (300 ms) → highlight (250 ms) → annotation (200 ms).
- Line draw-on left-to-right; bars grow from baseline; scatter points fade in clusters.
- Number counters 500 ms, easing out; no looping animation.
- On slide exit, stop all chart timers and dispose instances.

## Best-fit content

Analyst briefings, research findings, policy decks, operational reviews, product metrics, any argument where a number is the evidence.

## Avoid when

- The content is primarily qualitative or spatial without data.
- The audience needs a live explorable model rather than a fixed finding.
- There is no reliable data; never invent a chart to fill a slide.

## Proven combinations

- **Data Editorial + Swiss**: strict grid, grotesque headline, one hero chart.
- **Data Editorial + Scientific Journal**: rigorous axes/captions with editorial headlines.
- **Data Editorial + Premium Product**: metrics as proof inside a cinematic product story.

## Anti-patterns

- Chart title "Revenue by Quarter" instead of the finding.
- Legend with 8 series and no highlight.
- Dual axes used to manufacture a correlation.
- Truncated bar baselines.
- Animated charts that replay on every visit and distract.
- Decorative donuts/pies with many categories.

## Implementation checklist

- [ ] Headline states the finding and is supported by the chart.
- [ ] One highlighted series; base series muted.
- [ ] Axes labeled with units; scales honest.
- [ ] Source, n, and date in the caption.
- [ ] Direct labels where possible; legend only when necessary.
- [ ] Chart disposed on slide leave; no leaked timers.
- [ ] Color-blind safe categorical set; contrast verified.
