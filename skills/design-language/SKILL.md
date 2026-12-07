---
name: design-language
description: Turns an art-direction brief into an executable, consistent visual language for a whole deck: token layers, composition grammar, density rhythm, style-combination limits, and cross-slide audits. Use after art direction and before page layout when building or unifying a deck. Triggers: "视觉语言", "设计系统", "统一风格", "风格组合", "设计规范", "deck feels inconsistent", "make the visual system coherent", "design tokens for slides". Not for choosing the initial art direction (use art-direction) or for polishing one page (use layout-engine).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Design Language

## Role

Convert a creative art-direction brief into constraints that every slide can execute without re-deciding the look. The output is a small, versioned visual grammar: primitive tokens, semantic tokens, composition rules, density modes, and a rhythm map. It is not a mood board and not a CSS dump.

For works built under the Editorial Visual Engine, `references/visual-engine/README.md` is the binding contract. It supersedes conflicting rules in this skill, and the engine files own the detailed execution: `background-systems.md`, `type-system.md`, `card-grammar.md`, `asset-curation.md`, `generation-workflow.md`. The grammar is shared by `deck` and `report`; canvas numbers below are deck defaults, while `report` uses a scroll document and audits desktop and mobile reflow separately.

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

   Within those layers, add the engine token families:
   - Background systems: `--bg-base`, `--bg-glow`, `--bg-field`, `--bg-ink`, `--bg-grain`, plus `--bg-scrim` where text crosses decoration; one block per `[data-bg-system]`.
   - Type roles: `--face-hero`, `--face-editorial`, `--face-quote`, `--face-sans`, `--face-label`, `--face-condensed`, `--face-mono`, `--face-hand`, `--face-deco`, `--face-cjk-serif`, `--face-cjk-sans`, `--face-cjk-kai`, `--face-math`.
   - Font-color systems: `--ts-family`, `--ts-color`, `--ts-weight`, `--ts-track`, one block per `[data-type-system]`.
   - Card grammar: aliases for card surface, padding, rule, gap and radius used only by `[data-card]`, plus the declarations `data-card`, `data-card-kind`, `data-shape`, `data-grid`, `data-span`, `data-overlap`, `data-card-repeat`, `data-density`, `data-floating`.
3. Fix the canvas and grid contract. Default canvas is 1600x900. Use a 12-column grid with 96 px outer margins and 24 px gutters; dense scientific pages may use 8 columns and 64 px margins. Record exceptions explicitly.
4. Define density modes instead of one global spacing scale: `quiet`, `standard`, `dense`. Each mode sets type sizes, leading, vertical rhythm, max text width, and allowed component count. Every slide declares one mode and one dominant composition. Card density follows the same modes and adds a per-page contract: zero duplicate width x height pairs (unless `data-card-repeat` records the reason), at least two `data-grid` structures, at least three `data-shape` variants, one focal card plus 2-4 secondary cards, and at least one `data-floating` block. Reject three consecutive cards or slides of equal density; dense and quiet cards alternate.
5. Define the accent budget. One primary accent per slide, at most one secondary accent, and one alert/negative color reserved for meaning. Accent use must have a semantic role: data series, state, emphasis, or navigation. Never use accent as filler. Background fields, veils and blooms are not accents: they are field structure and sit outside the accent budget. The 2-3 background systems share one hue thread and one material family; an 8% bloom is a light event, never a third palette or a decorative accent.
6. Define the style-combination matrix and a rotation schedule. Limit a slide to two style families plus one accent language, and one act to three. A deck may rotate 2–6 recipes from `references/style-atlas/` across chapters, but every rotation keeps the same spine: grid origin, the work's 2-3 background-system ids and hue thread, its 5-15 face-role map, its 3-5 font-color systems, its asset language, semantic color logic and interaction grammar. The work declares those counts once on the root (`data-bg-systems`, `data-type-systems`, `data-font-count`); a rotation changes chapter register, not the spine. Reject combinations that contradict structural rules (Brutalism + glassmorphism), not merely combinations that feel unusual.
7. Expose style recipes as an override layer, not a replacement for semantics. `style-atlas.css` supplies `--style-base`, `--style-ink`, `--style-accent`, support tokens and contrast values through `data-style`. Map them onto surface/text/accent roles and onto the chosen `--bg-*`, `--face-*` and `--ts-*` values; never let a style recipe redefine `positive`, `negative`, chart series order or focus, add a fourth background system, render a face outside the declared map, or replace the asset language.
8. Draw a density-rhythm waveform across the deck. Mark each slide quiet, standard, or dense. Reject three consecutive slides with the same density or the same dominant composition. Chapter dividers and conclusions intentionally break the rhythm.
9. Emit the token CSS and a one-page usage sheet. Validate contrast, font fallback, token coverage and style-recipe coverage before any page work starts.
10. Audit three representative slides (opening, data-heavy, conclusion) against the grammar and the engine gates. Run `node scripts/check-assets.mjs` for the manifest and `node scripts/audit-visual.mjs --url <url> --name <work>` for rendered backgrounds, faces, type systems, cards and assets; retain screenshots and audit output. Any value not sourced from a token is a defect unless listed as a documented exception.

## Decision rules

- Canvas contract: `deck` is 1600x900 logical pixels, scaled with `transform: scale()`; never reflow a fixed presentation layout into a phone layout. `report` is a scroll document with CSS Grid/Flexbox; desktop and mobile reflow are both first-class and audited at 390 px.
- Type scale ratio: 1.25 for dense decks, 1.333 for editorial decks. Display sizes are allowed to break the scale.
- Spacing: 4 px base; only 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 are valid. Hairlines are 1 px at 1600-wide canvas.
- Radii: choose one stance and keep it. Editorial/scientific decks usually use 0-4 px; product decks may use 12-24 px. Mixed radii require a component-level reason.
- Shadows: at most two elevation levels, each with a named purpose. No decorative shadow stacks.
- Chapter variation: a new chapter may change hue, image treatment, density or style recipe, but must keep the same 2-3 background-system ids, 5-15 face-role map, 3-5 font-color systems, asset language, grid origin and interaction grammar.
- Style rotation: write the schedule as `slide range | style id | role (spine/act/accent) | background system | density | hinge`. At most two styles on one slide, three in one act, 2–6 in one deck. A rotation without a named hinge is a crossfade, not a direction.
- Engine counts: exactly 2-3 background systems (`data-bg-systems`), 5-15 rendered faces equal to `data-font-count`, 3-5 font-color systems (`data-type-systems`), card variance 0 duplicate width x height pairs / >=2 grids / >=3 shapes / 1 focal + 2-4 secondary. `NOT_RUN` is never `PASS`.
- Dark/light: both modes share semantic tokens; do not invert raw colors mechanically.

## Quality bar

- At least 90% of visual values resolve through semantic or component tokens.
- Every slide declares a density mode and one dominant composition; the work declares 2-3 background systems, 5-15 faces and 3-5 font-color systems on the root.
- Contrast: body text >= 4.5:1, large text >= 3:1, non-text UI >= 3:1; every background system also passes a scrim/readability check where decoration sits under text.
- Card variance: 0 duplicate width x height pairs (or documented), >=2 grids, >=3 shapes, >=1 span/overlap, 1 focal + 2-4 secondary, >=1 `data-floating` block per page.
- Assets: every `data-asset-id` resolves to a manifest item scoring >=80 with relevance >=24; 0 duplicate binaries, 0 unexplained uses, 0 failed loads.
- No more than two accent hues visible on one slide, excluding data series that require more; background fields and blooms never count as accents.
- An audit of the three representative slides finds zero undocumented one-off values; `node scripts/check-assets.mjs` and `node scripts/audit-visual.mjs --url <url> --name <work>` have been run and their output retained. `NOT_RUN` is never `PASS`.
- The token file can be dropped into a new deck and reproduce the same identity.

## Anti-patterns

- A token file containing only brand colors and font names; no composition or density rules.
- Per-slide bespoke tokens that make the deck "consistent" only in name.
- Purple-blue gradient plus glass cards used as the default "AI" look.
- Three consecutive slides with title plus three rounded cards.
- Mixing three style families on one slide because each looked good in isolation.
- Rotating a style recipe without keeping the grid, background systems, face roles, asset language or interaction grammar.
- Using a style recipe to override semantic states or chart series order.
- Using accent color on every element until nothing is emphasized.
- A single site-wide gradient, a per-card gradient, or one two-stop linear gradient presented as a background system.
- Counting fallbacks, weights or unused stacks as faces; paying for 5-15 faces with novelty instead of roles.
- Treating a background bloom or field as an accent; spending the 8% bloom and then adding a second accent motif.
- Five equal cards, all-rounded cards in one bento grid, or repeated card sizes with no `data-card-repeat` reason.
- Rotating a style recipe while swapping background-system ids, face roles or asset language under it.
- Reusing one image binary across cards, or as both background and subject, without a recorded `approvedReuse` pair.
- Copying a reference deck's exact palette and layout while claiming a new identity.

## Reference loading

- `references/visual-engine/README.md` for the binding contract; `background-systems.md`, `type-system.md`, `card-grammar.md`, `asset-curation.md` and `generation-workflow.md` for the rules this skill's tokens must express.
- `scripts/check-assets.mjs` and `scripts/audit-visual.mjs` for the automated gates (C1-C10, A1-A10).
- `references/design-principles/` for hierarchy, contrast, rhythm, and Gestalt rules.
- `references/visual-styles/` for the two chosen style families and their combination notes.
- `references/style-atlas/` for 30 executable style recipes, fusion pairs and the rotation schedule format.
- `references/color-palettes/` for a starting palette, then adapt it rather than shipping it unchanged.
- `references/layout-patterns/` for the composition vocabulary the grammar must permit.
- `design-system/tokens/` for the live token source of truth.

## Hand-off

Return to `presentation-director`: token file paths, density-rhythm map, style-combination and rotation decisions, the background-system ids and `--bg-*` tokens, the 5-15 face-role map and `data-font-count`, the 3-5 `data-type-system` ids and `--ts-*` tokens, the card attribute contract, and the three audit results with script output. Pass the token contract to `layout-engine`, `typography`, `color-design`, and `frontend-engineering`; pass style ids and `data-style` hooks to `style-atlas` and `frontend-engineering`; pass motion constraints to `motion-design`. Report engine gates C1-C10 and A1-A10 with evidence; `NOT_RUN` is never `PASS`. Do not re-explain the art-direction concept in each sibling skill.
