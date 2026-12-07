---
name: color-design
description: Designs a semantic, accessible color system for presentations, including palette selection, light/dark modes, chapter moods, data-series colors, chart contrast, and color-vision checks. Use when choosing or auditing deck colors. Triggers: "配色", "色彩系统", "色板", "图表配色", "对比度", "color palette", "dark mode slides", "chart colors", "accessible contrast". Not for overall art direction (use art-direction) or texture and imagery (use visual-assets).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Color Design

## Role

Build color as information architecture: surface hierarchy, text contrast, semantic states, and distinguishable data series. Color must survive projection, poor room lighting, and color-vision deficiency. Brand color is an input, not the whole system.

## When to invoke

- Selecting a palette or adapting a reference palette to a new deck.
- Charts are hard to read or series are indistinguishable.
- The deck needs light/dark variants or per-chapter color moods.
- Contrast or accessibility checks fail.

## Inputs

- Art-direction color keywords, brand constraints, and forbidden colors.
- Content semantics: categories, positive/negative states, data series count.
- Surface strategy: paper/light, dark cinematic, mid-tone industrial, or mixed by chapter.
- Target projector or display characteristics.

## Workflow

1. Choose a harmony strategy from the content: monochromatic for restraint, analogous for continuity, complementary for tension, triadic for categorical variety, split-complementary for a dominant accent with two supporting hues. Write down why.
2. Build a 9-step scale for each hue family (50, 100, 200, 300, 400, 500, 600, 700, 800, 900). Do not ship only 500-level colors. Use a perceptually even progression, not linear RGB interpolation.
3. Assign semantic roles: canvas, raised surface, sunken surface, text-primary, text-secondary, text-muted, rule, accent-primary, accent-secondary, positive, warning, negative, focus. Components consume roles, never raw hex.
4. Set the surface strategy. A light scientific deck might use warm paper `#F7F4EC` with ink `#1A1D1C`; a cinematic deck might use `#0B0E12` rather than pure black to preserve shadow detail. Pure black plus pure white is allowed only as a deliberate high-contrast statement. When using a `style-atlas` recipe, treat its `70/22/8` colors as a field ratio — 70% ground, 22% ink/structure, 8% accent — not three equal swatches. If `accent/base` is below 3:1, use the accent as a fill with ink text, never as body text.
5. Build the data-series palette. Use 6-8 categorical colors with similar perceptual weight, checked for deuteranopia and protanopia. Do not rely on red/green alone. For sequential data, use one hue with lightness and chroma progression; for diverging data, use two hues with a neutral midpoint.
6. Check contrast for every text/background pairing and every chart label/background pairing. Body >= 4.5:1, large text >= 3:1, graphical objects >= 3:1. For thin lines and small annotations, target 4.5:1.
7. Define chapter moods as token overrides, not as new palettes. A chapter may shift canvas temperature or accent hue while keeping value structure, text contrast, and data-series order.
8. Define light/dark mappings through semantic tokens. Recheck charts, shadows, grids, and focus rings in both modes; do not merely invert.
9. Run a color-vision simulation and a grayscale check. If two series collapse in grayscale, add shape, pattern, direct labels, or position encoding.
10. Document color usage: which accent means what, where the alert color may appear, and which colors are reserved for data.

## Decision rules

- Accent budget: one primary accent per slide, one secondary accent maximum, and semantic colors only for their meaning. A style recipe's accent follows the same budget even when the recipe looks louder.
- Style rotation keeps color semantics: a new chapter may swap the ground and accent hue, but chart series order, positive/negative meaning and focus color stay stable. Re-run contrast and grayscale checks after every rotation.
- Do not use the same hue for decoration and for data if it creates ambiguity.
- Saturation is a hierarchy tool. Large surfaces use lower chroma; small highlights may use higher chroma.
- On projectors, avoid low-contrast mid-greys and thin light text on mid-tone backgrounds.
- Chart gridlines must be quieter than data: typically 8-14% opacity of text color.
- Sequential scales must remain monotonic in lightness; never reverse a scale between panels.
- Dark mode requires slightly lower saturation for large fills and slightly higher lightness for small text.
- If the brand color fails contrast, use it as an accent shape, not as body text.

## Quality bar

- Every semantic token has a documented role and at least one verified pairing.
- All text meets WCAG 2.2 AA contrast at the target sizes.
- Categorical series remain distinguishable in normal vision, deuteranopia, protanopia, and grayscale.
- Charts use color plus at least one non-color cue where series count exceeds four.
- Light and dark variants both pass contrast and look intentionally designed.
- No more than two accent hues appear on a single slide without a data reason.

## Anti-patterns

- Purple-to-blue gradient as the default "technology" palette.
- Ten neon colors with equal weight, leaving no hierarchy.
- Red/green as the only distinction between success and failure.
- Pure black backgrounds with pure white body text for long reading.
- Low-contrast grey captions on a mid-grey surface.
- Using the alert color for decoration.
- Random per-slide palettes that break chapter continuity.
- Copying a style recipe's three hex values as equal areas; the 70/22/8 ratio is the system.
- Using a low-contrast style accent for body text because it looks good as a swatch.
- Copying a palette without checking projector contrast.

## Reference loading

- `references/color-palettes/` for complete starting palettes and chart series sets.
- `references/style-atlas/` for 70/22/8 style palettes and their measured ink/base and accent/base contrast.
- `references/design-principles/` for contrast, hierarchy, and simultaneous contrast.
- `design-system/colors/` for the live palette tokens and semantic mappings.
- `references/visualization/` for chart-specific color rules.

## Hand-off

Return to `presentation-director`: palette tokens, semantic role map, contrast report, color-vision and grayscale results, and light/dark notes. Pass chart series tokens to `scientific-visualization` and `infographic-design`; pass surface and accent tokens to `layout-engine`, `typography`, and `frontend-engineering`.
