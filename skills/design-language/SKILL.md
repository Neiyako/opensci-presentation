---
name: design-language
description: Turns an art-direction brief into an executable, consistent visual language for a whole deck: token layers, composition grammar, density rhythm, style-combination limits, and cross-slide audits. Use after art direction and before page layout when building or unifying a deck. Triggers: "视觉语言", "设计系统", "统一风格", "风格组合", "设计规范", "deck feels inconsistent", "make the visual system coherent", "design tokens for slides". Not for choosing the initial art direction (use art-direction) or for polishing one page (use layout-engine).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Design Language

## Role

Convert a creative art-direction brief into constraints that every slide can execute without re-deciding the look. The output is a small, versioned visual grammar: primitive tokens, semantic tokens, composition rules, density modes, and a rhythm map. It is not a mood board and not a CSS dump.

## When to invoke

- The art-direction brief is approved and at least one representative slide exists.
- The deck is growing and slide-level decisions are drifting (new radii, new accent hues, new title sizes).
- A series of decks must share an identity without sharing a rigid template.
- A designer or agent needs to add slides later without the original context.

## Inputs

- Art-direction brief: concept, 5-7 visual keywords, color direction, type direction, image language, motion language.
- Content outline with slide count, chapter boundaries, and density expectations.
- Hard constraints: brand assets, required fonts, accessibility target, deployment target.
- Existing tokens or components, if any, with a note on what may change.

## Workflow

1. Translate each visual keyword into 2-3 falsifiable rules. "Precise" must become, for example, 1 px rules, optical margins, tabular numerals, no rounded corners above 4 px. A keyword without rules is decoration.
2. Build three token layers in `design-system/tokens/`:
   - Primitive: raw values only (`--ink-900: #161918`, `--space-4: 16px`).
   - Semantic: role-based aliases (`--surface-canvas`, `--text-primary`, `--rule-hairline`, `--accent-data`).
   - Component: scoped aliases used by slides and components (`--slide-title-size`, `--chart-grid-color`).
3. Fix the canvas and grid contract. Default canvas is 1600x900. Use a 12-column grid with 96 px outer margins and 24 px gutters; dense scientific pages may use 8 columns and 64 px margins. Record exceptions explicitly.
4. Define density modes instead of one global spacing scale: `quiet`, `standard`, `dense`. Each mode sets type sizes, leading, vertical rhythm, max text width, and allowed component count. Every slide declares one mode.
5. Define the accent budget. One primary accent per slide, at most one secondary accent, and one alert/negative color reserved for meaning. Accent use must have a semantic role: data series, state, emphasis, or navigation. Never use accent as filler.
6. Define the style-combination matrix and a rotation schedule. Limit a slide to two style families plus one accent language, and one act to three. A deck may rotate 2–6 recipes from `references/style-atlas/` across chapters, but every rotation keeps the same grid origin, type roles, semantic color logic and interaction grammar. Reject combinations that contradict structural rules (Brutalism + glassmorphism), not merely combinations that feel unusual.
7. Expose style recipes as an override layer, not a replacement for semantics. `style-atlas.css` supplies `--style-base`, `--style-ink`, `--style-accent`, support tokens and contrast values through `data-style`. Map them onto surface/text/accent roles; never let a style recipe redefine `positive`, `negative`, chart series order or focus.
8. Draw a density-rhythm waveform across the deck. Mark each slide quiet, standard, or dense. Reject three consecutive slides with the same density or the same dominant composition. Chapter dividers and conclusions intentionally break the rhythm.
9. Emit the token CSS and a one-page usage sheet. Validate contrast, font fallback, token coverage and style-recipe coverage before any page work starts.
10. Audit three representative slides (opening, data-heavy, conclusion) against the grammar. Any value not sourced from a token is a defect unless listed as a documented exception.

## Decision rules

- Canvas contract: 1600x900 logical pixels, scaled with `transform: scale()`; never reflow a fixed presentation layout into a phone layout.
- Type scale ratio: 1.25 for dense decks, 1.333 for editorial decks. Display sizes are allowed to break the scale.
- Spacing: 4 px base; only 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 are valid. Hairlines are 1 px at 1600-wide canvas.
- Radii: choose one stance and keep it. Editorial/scientific decks usually use 0-4 px; product decks may use 12-24 px. Mixed radii require a component-level reason.
- Shadows: at most two elevation levels, each with a named purpose. No decorative shadow stacks.
- Chapter variation: a new chapter may change hue, image treatment, density or style recipe, but must keep the same type roles, grid origin, semantic color logic and interaction grammar.
- Style rotation: write the schedule as `slide range | style id | role (spine/act/accent) | density | hinge`. At most two styles on one slide, three in one act, 2–6 in one deck. A rotation without a named hinge is a crossfade, not a direction.
- Dark/light: both modes share semantic tokens; do not invert raw colors mechanically.

## Quality bar

- At least 90% of visual values resolve through semantic or component tokens.
- Every slide declares a density mode and one dominant composition.
- Contrast: body text >= 4.5:1, large text >= 3:1, non-text UI >= 3:1.
- No more than two accent hues visible on one slide, excluding data series that require more.
- An audit of the three representative slides finds zero undocumented one-off values.
- The token file can be dropped into a new deck and reproduce the same identity.

## Anti-patterns

- A token file containing only brand colors and font names; no composition or density rules.
- Per-slide bespoke tokens that make the deck "consistent" only in name.
- Purple-blue gradient plus glass cards used as the default "AI" look.
- Three consecutive slides with title plus three rounded cards.
- Mixing three style families on one slide because each looked good in isolation.
- Rotating a style recipe without keeping the grid, type roles or interaction grammar.
- Using a style recipe to override semantic states or chart series order.
- Using accent color on every element until nothing is emphasized.
- Copying a reference deck's exact palette and layout while claiming a new identity.

## Reference loading

- `references/design-principles/` for hierarchy, contrast, rhythm, and Gestalt rules.
- `references/visual-styles/` for the two chosen style families and their combination notes.
- `references/style-atlas/` for 30 executable style recipes, fusion pairs and the rotation schedule format.
- `references/color-palettes/` for a starting palette, then adapt it rather than shipping it unchanged.
- `references/layout-patterns/` for the composition vocabulary the grammar must permit.
- `design-system/tokens/` for the live token source of truth.

## Hand-off

Return to `presentation-director`: token file paths, density-rhythm map, style-combination and rotation decisions, and the three audit results. Pass the token contract to `layout-engine`, `typography`, `color-design`, and `frontend-engineering`; pass style ids and `data-style` hooks to `style-atlas` and `frontend-engineering`; pass motion constraints to `motion-design`. Do not re-explain the art-direction concept in each sibling skill.
