---
name: typography
description: Builds a multilingual presentation type system covering Latin, Chinese, Japanese, mathematics, and scientific notation, with offline font stacks, sizing, measure, fallback behavior, and rendering QA. Use when choosing or auditing type for slides. Triggers: "字体", "排版", "中文排版", "中英混排", "字体搭配", "font pairing", "typography system", "CJK line breaking", "math typesetting". Not for general page layout (use layout-engine) or color decisions (use color-design).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Typography

## Role

Define a type system that stays legible on a projector, credible for scientific content, and correct for mixed Chinese, Latin, Japanese, and mathematical text. Typography is the primary carrier of hierarchy in a presentation; it must be decided before page composition.

## When to invoke

- Selecting fonts or building the type scale for a new deck.
- Mixed-language content causes inconsistent baselines, punctuation, or line breaks.
- Mathematical formulas, units, code, or data tables need typographic treatment.
- Text overflows, clips, or loses hierarchy at 1366x768 or 1920x1080.

## Inputs

- Content language mix and expected text volume per slide.
- Art-direction keywords and the chosen style family.
- Available local font files or permitted font packages.
- Target displays and the minimum viewing distance.

## Workflow

1. Classify text roles before choosing fonts: display, heading, subheading, body, caption, label, data, code, math. Each role gets one stack and 2-3 allowed weights.
2. Choose at most two Latin families and at most two CJK families. A typical editorial pairing is a high-contrast serif display with a neutral sans body; a technical pairing is a grotesque display with a mono label face. Do not pair two competing display faces.
3. Build fallback stacks with metric-aware ordering. Put the Latin face first, then the CJK face, then system fallbacks:
   `"Inter Variable", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`.
   For serif CJK: `"Source Serif 4", "Source Han Serif SC", "Songti SC", "Noto Serif CJK SC", serif`.
4. Set the type scale for a 1600x900 canvas. Example editorial scale: display 112/0.95, h1 64/1.05, h2 40/1.15, h3 28/1.25, body 20/1.6, caption 13/1.5, label 12/1.4 with 0.08em tracking, data 28 with tabular numerals. Dense scientific pages may use body 18 and h2 32; never go below 14 px for projected body text.
5. Set measure and alignment. Body text max 62-72 Latin characters or 26-34 CJK characters per line. Prefer left alignment; justify only with proper CJK/Latin spacing and hyphenation rules. Avoid centered body paragraphs longer than three lines.
6. Correct CJK mixed setting: add 0.25em of spacing between CJK and Latin/numerals when the renderer does not do it; use CJK punctuation in Chinese text; enable `line-break: strict`, `word-break: normal`, and `text-spacing-trim: trim-start` where supported. Never letter-space Chinese body text; 0.02em maximum.
7. Treat numerals as data. Use `font-variant-numeric: tabular-nums` for tables, axes, counters, and aligned metrics. Use proportional numerals in display headlines when the face provides better shapes.
8. Typeset math with KaTeX. Keep math font sizing at 1.0-1.15x body size, align multi-line derivations on `=`, and never italicize CJK inside formulas. Units use a thin space and upright symbols; variables stay italic.
9. Handle loading and failure. Self-host WOFF2, preload only the display face and body face, use `font-display: swap`, and define `size-adjust` fallbacks where available. If a font fails, the deck must remain readable, not collapse.
10. QA at 1920x1080, 1600x900, 1366x768, and 1280x720. Check clipping, orphan lines, widows, heading wrap, and CJK punctuation at line starts.

## Decision rules

- One display voice, one body voice, one label/data voice. More than three voices requires an editorial reason.
- Display type may be oversized and tightly leaded; body type may not.
- If content is data-dense, reduce type count before reducing size below 16 px.
- Chinese body leading: 1.7-1.8. Latin body leading: 1.5-1.65. Mixed text uses the larger leading.
- Headline tracking: -0.01 to -0.03em for large Latin; 0 for CJK. Label tracking: 0.06-0.12em uppercase Latin; 0.05em CJK.
- Do not use all-caps for Chinese. Do not use synthetic bold or synthetic italic.
- Code and labels use a mono face only when character alignment or technical identity matters.

## Quality bar

- Zero clipped text at all five target resolutions.
- Body contrast >= 4.5:1; large display >= 3:1.
- Chinese punctuation, quotation marks, and mixed spacing are correct.
- Typographic hierarchy is readable from the back of a room: title, subtitle, body, caption are distinguishable at a glance.
- Font loading failure produces a documented fallback, not invisible text.
- Math renders without layout shift and aligns with surrounding baselines.

## Anti-patterns

- Using one font family for every role and calling it minimal.
- Six weights of the same face competing on one slide.
- 12 px body text on a 1600x900 canvas.
- Letter-spacing Chinese text to make it "airy".
- Centering long paragraphs.
- Mixing Songti display with another serif body at similar weight.
- Loading five Google Fonts over the network with no local fallback.
- Italicizing Chinese or using straight quotes in Chinese copy.

## Reference loading

- `references/typography/` for pairings, scales, CJK rules, and math conventions.
- `references/design-principles/` for hierarchy and reading-distance guidance.
- `design-system/typography/` for the live font stacks and type tokens.
- `references/visual-styles/` for style-specific type behavior.

## Hand-off

Return to `presentation-director`: chosen stacks, type scale, CJK rules, loading strategy, and QA screenshots at the target resolutions. Pass type tokens to `layout-engine`, `color-design`, `infographic-design`, and `frontend-engineering`; pass any type animation needs to `motion-design`.
