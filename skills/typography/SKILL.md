---
name: typography
description: Builds a multilingual presentation type system covering Latin, Chinese, Japanese, mathematics, and scientific notation, with offline font stacks, sizing, measure, fallback behavior, and rendering QA. Use when choosing or auditing type for slides. Triggers: "字体", "排版", "中文排版", "中英混排", "字体搭配", "font pairing", "typography system", "CJK line breaking", "math typesetting". Not for general page layout (use layout-engine) or color decisions (use color-design).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Typography

## Role

Define a type system that stays legible on a projector, credible for scientific content, and correct for mixed Chinese, Latin, Japanese, and mathematical text. Typography is the primary carrier of hierarchy in a presentation; it must be decided before page composition. Under the Editorial Visual Engine, `references/visual-engine/type-system.md` is the binding contract; it supersedes conflicting limits in this skill, notably the old two-Latin + two-CJK cap.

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
- Artifact mode (`deck` or `report`) and its body floor: 18 px deck, 16 px report.

## Workflow

1. Classify text roles with the engine's 13-role vocabulary: `hero-display`, `editorial-serif`, `sans`, `mono`, `decorative`, `handwritten`, `condensed`, `label`, `cjk-serif`, `cjk-sans`, `cjk-kai`, `math`, `quote`. Each face gets one primary role; a family may hold at most two adjacent roles. The full role table, sizes, weights and leading live in `references/visual-engine/type-system.md` §2.
2. Apply the 5-15 face rule to every visual-engine work. A face is a family actually rendering visible text, counted per work, normalizing `Variable` and width/weight instances; unused fallbacks and tokens do not count. 5-15 is the bound: fewer is one-voice, more is a type zoo. A page may show 3-6 faces; the work carries the total. Keep exactly one reading face for body copy and plan Latin and CJK separately — do not pick one Latin face and assume the CJK fallback is a design decision.
3. Build fallback stacks with metric-aware ordering. Put the Latin face first, then the CJK face, then system fallbacks:
   `"Inter Variable", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`.
   For serif CJK: `"Source Serif 4", "Source Han Serif SC", "Songti SC", "Noto Serif CJK SC", serif`. Use local WOFF2, `font-display: swap`, real metric fallbacks, and test the exact headline string with fonts blocked.
4. Set the type scale for the artifact mode. A deck uses a 1600x900 canvas; a report uses the scroll scale in `type-system.md` §5. Example editorial deck scale: display 112/0.95, h1 64/1.05, h2 40/1.15, h3 28/1.25, body 20/1.6, caption 13/1.5, label 12/1.4 with 0.08em tracking, data 28 with tabular numerals. Body floor is 18 px deck / 16 px report — never 12-14 px for body on any canvas. Dense pages may reduce face count before they reduce body size; they may not cut below the floor.
5. Set measure and alignment. Body text max 62-72 Latin characters or 26-34 CJK characters per line. Prefer left alignment; justify only with proper CJK/Latin spacing and hyphenation rules. Avoid centered body paragraphs longer than three lines.
6. Correct CJK mixed setting: add 0.25em of spacing between CJK and Latin/numerals when the renderer does not do it; use CJK punctuation in Chinese text; enable `line-break: strict`, `word-break: normal`, `text-spacing-trim: space-all`, and `text-autospace: normal` where supported. Never letter-space Chinese body text; 0.02em maximum on labels.
7. Treat numerals as data. Use `font-variant-numeric: tabular-nums` for tables, axes, counters, and aligned metrics. Use proportional numerals in display headlines when the face provides better shapes.
8. Typeset math with KaTeX. Keep math font sizing at 1.0-1.15x body size, align multi-line derivations on `=`, and never italicize CJK inside formulas. Units use a thin space and upright symbols; variables stay italic.
9. Define 3-5 font-color systems. Each is a named combination of family + color + weight + tracking + surface (`ink-on-paper`, `chalk-on-cyan`, `ochre-annotation`, `ivory-on-noir`, `vermillion-emphasis`), implemented as `--ts-family`, `--ts-color`, `--ts-weight`, `--ts-track` and declared with `data-type-system`. One system per block; never a per-paragraph color. Each system carries its measured contrast against its surface.
10. Lock anti-randomness before composition. Fix the face set and role map, declare `data-font-count` once, allow at most two weights per face per page and three per work; voice changes only at section boundaries or declared blocks. Do not carry paragraphs in mono, decorative or handwritten faces, and do not use `condensed` to set CJK width.
11. Handle loading and failure. Self-host WOFF2, preload only the display face and body face, use `font-display: swap`, and define `size-adjust` fallbacks where available. If a font fails, the work must remain readable, not collapse.
12. QA at 1920x1080, 1600x900, 1366x768, and 1280x720; for report mode also 390 px. Check clipping, orphan lines, widows, heading wrap, CJK punctuation at line starts, and run the type audit hooks from `references/visual-engine/type-system.md` §8 (computed first-family tokens, body size, CJK leading, contrast). Screenshots are the evidence; a script cannot pass a work alone.

## The 13 type roles

| Role | Job | Key constraint |
|---|---|---|
| `hero-display` | cover / chapter title | oversize, tight leading; never body |
| `editorial-serif` | expressive headings, pull quotes | can be italic; never data |
| `sans` | body reading | >=18 px deck / >=16 px report; primary legibility face |
| `mono` | data, code, metrics, labels | tabular numerals; never long prose |
| `decorative` | one motif word, folio, stamp | <=8% of visible text |
| `handwritten` | annotation, field note | short strings only |
| `condensed` | dense labels, running heads | tracking >=0.06em; never CJK width |
| `label` | navigation, captions, metadata | uppercase acceptable |
| `cjk-serif` | Chinese editorial body/heading | 1.7-1.8 leading |
| `cjk-sans` | Chinese UI/body | no letter-spacing on body |
| `cjk-kai` | Chinese annotation/quote | short strings |
| `math` | formulas, units | KaTeX or equivalent |
| `quote` | long quotations | measure 26-34 CJK chars |

Sizes, weights and leading per role are in `references/visual-engine/type-system.md` §2. 中文角色名：主展示、编辑衬线、正文黑体、等宽、装饰体、手写、窄体、标签、中文宋体、中文黑体、中文楷体、数学、引文。

## Decision rules

- One primary role per face, at most one adjacent role. The work carries 5-15 faces, not a fixed three-voice cap; breadth comes only from non-body roles.
- Display type may be oversized and tightly leaded; body type may not.
- If content is data-dense, reduce face count before reducing body size; the floor is 18 px deck / 16 px report.
- 3-5 font-color systems declared as `data-type-system`, each documented with family, color, weight, tracking, surface and measured contrast. One system per block, never a per-paragraph color.
- The old two-Latin + two-CJK cap does not apply to visual-engine works; outside the engine keep it only as a documented constraint.
- Chinese body leading: 1.7-1.8. Latin body leading: 1.5-1.65. Mixed text uses the larger leading.
- Headline tracking: -0.01 to -0.03em for large Latin; 0 for CJK. Label tracking: 0.06-0.12em uppercase Latin; 0.05em CJK.
- Do not use all-caps for Chinese. Do not use synthetic bold or synthetic italic.
- Code and labels use a mono face only when character alignment or technical identity matters.

## Quality bar

- Zero clipped text at 1920x1080, 1600x900, 1366x768 and 1280x720, and at 390 px in report mode.
- Body contrast >= 4.5:1; large display >= 3:1.
- 5 <= distinct rendered families <= 15 and equal to `data-font-count`; 3-5 distinct `data-type-system` ids, used = declared.
- One reading face carries body copy; body size >=18 px deck / >=16 px report.
- Chinese punctuation, quotation marks, and mixed spacing are correct; Chinese body leading 1.7-1.8 and no letter-spaced Chinese body.
- Typographic hierarchy is readable from the back of a room: title, subtitle, body, caption are distinguishable at a glance.
- `decorative` + `handwritten` + `cjk-kai` <=8% of visible text and never a paragraph; math renders at 1.0-1.15x body on the surrounding baseline.
- Font loading failure produces a readable documented fallback, not invisible text or a silent mid-word CJK fallback.
- Type audit output from `references/visual-engine/type-system.md` §8 and screenshots are retained; `NOT_RUN` is never `PASS`.

## Anti-patterns

- Using one font family for every role and calling it minimal.
- Counting stacks, weights or unused fallbacks as faces; treating 5-15 as a quota to fill with novelty.
- Six weights of the same face competing on one slide; more than two weights per face per page.
- 12-14 px body text on any canvas; body set in mono, handwriting, decorative or condensed.
- Letter-spacing Chinese text to make it "airy"; all-caps Chinese.
- Centering long paragraphs.
- Mixing Songti display with another serif body at similar weight; `editorial-serif` and `quote` at matching weight on one card.
- Per-paragraph color switching or more than five font-color systems.
- Loading five Google Fonts over the network with no local fallback; silent mid-word CJK fallback.
- Italicizing Chinese, using straight quotes in Chinese copy, or synthetic bold/italic.

## Reference loading

- `references/visual-engine/type-system.md` and `references/visual-engine/README.md` §3 for the binding face, role, font-color and audit rules.
- `references/visual-engine/generation-workflow.md` for gates C2 and C3 and the two-round verdict policy.
- `references/typography/` for pairings, scales, CJK rules, and math conventions.
- `references/design-principles/` for hierarchy and reading-distance guidance.
- `design-system/typography/` for the live font stacks and type tokens.
- `references/visual-styles/` for style-specific type behavior.
- `scripts/audit-visual.mjs` for the rendered type audit: faces, `data-type-system` ids, body size, CJK leading and contrast.

## Hand-off

Return to `presentation-director`: the chosen face-role map (5-15 families and `data-font-count`), the 3-5 font-color systems with `--ts-*` tokens and measured contrast, the fixed reading face, Latin/CJK stacks, type scale by mode, loading strategy, and audit output plus screenshots at the target resolutions. Pass `--face-*` tokens, the role map and `data-type-system` ids to `layout-engine`, `color-design`, `design-language`, `infographic-design`, and `frontend-engineering`; pass any type animation needs to `motion-design`. Report gates C2 and C3 with evidence; `NOT_RUN` is never `PASS`.
