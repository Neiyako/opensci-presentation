---
name: layout-engine
description: Composes deck slides on a fixed 1600x900 canvas and report sections as a responsive scroll document, with a dominant composition, card-grammar variance, hierarchy, density rhythm, and one focal point. Chooses from 30 layout patterns under the Editorial Visual Engine. Use when building or fixing a deck slide or report section. Triggers: "排版", "这一页怎么排", "layout", "slide composition", "页面太乱", "页面太空", "overflow", "hierarchy". Not for choosing the deck-wide style (use art-direction) or for charts (use scientific-visualization).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Layout Engine

## Role

Give every page one dominant composition that expresses its job. Layout is not decoration; it is the argument's spatial form. A page is one deck slide (1600×900 logical) or one report `<section data-bg-system>`.

## Artifact modes

Decide the mode before layout and declare it on `<html data-artifact="deck|report">`. The Editorial Visual Engine owns both modes; when its contract conflicts with this skill or a style recipe, the contract wins.

### Deck — fixed canvas

- Logical canvas: 1600×900; the whole canvas scales with one transform.
- Default margins 56–64 px; editorial pages may use 44 px; dense technical pages 48 px.
- Grid: 12 columns, 24 px gutters; dense pages may use 8 columns.
- Type is sized in logical pixels and scales with the canvas.
- Keep HUD/navigation outside the canvas.
- Never reflow a deck into a phone layout: mobile is the whole canvas scaled. A phone-first brief must use `report`.
- Evidence at 1600×900 and 1280×720; documented print/reflow exceptions are allowed.

### Report — responsive document

- Scroll document built with CSS Grid/Flexbox; desktop and mobile are both first-class.
- Desktop uses a 12-column grid; card containers set `align-items:start` so rows do not equalize card heights.
- Reflow at ≤720 px and ≤560 px: editorial → one column with alternating 100/92/88% widths; bento → 2 columns ≤720, 1 column ≤560, every third card breaks out to 100vw; rail → vertical rail with the active step enlarged; split → stacked seam; free → 8–24 px overlap over decoration only.
- Audited at 390×844: `scrollWidth ≤ clientWidth+1`, no clipped text, targets ≥44×44, full-bleed persists, no card hidden. A report may not declare a mobile exception.

Both modes obey the card gates below. The report substitutes gates at 390 px exactly as `references/visual-engine/card-grammar.md` §8 defines; deck reflow exceptions must be documented.

## Canvas contract

Deck margins, grid, and scale are fixed at the sizes above; do not rescale type per slide to fit content. Report measures come from the responsive grid, not from the deck canvas. In both modes the page field carries the background system and the content layer carries cards and floating blocks.

## Layout selection

Pick by the page's job:

| Job | Composition |
| --- | --- |
| Declare a thesis | full-bleed statement, giant type, one supporting artifact |
| Show a system | full-width stage with layered bands, or asymmetric diagram + detail |
| Compare before/after | split field with a hard seam, or two stacked acts |
| Show one number | oversized numeral, small caption, one context line |
| Tell a process | horizontal rail, vertical ladder, or loop diagram |
| Show evidence | chart stage + interpretation column + source foot |
| Explore relations | graph canvas + detail panel + filter bar |
| Present a product | interface window + copy column + one annotation |
| Close | editorial statement + ask/conditions, not a summary grid |

## Card grammar

Replace uniform components with content-shaped cards. Mark every card:

```html
<article data-card data-card-kind="data" data-shape="cut-corner">…</article>
```

Taxonomy, shape recipes, grid CSS, and audit hooks live in `references/visual-engine/card-grammar.md`. Hard gates for one page (desktop viewport; report mobile substitutions in §8):

1. **0 duplicate width×height card rects** (±1 px). Vary span, height, or both; a deliberate repeat needs `data-card-repeat="reason"`.
2. **≥2 grid structures** among card containers (`data-grid="editorial|bento|rail|split|free|stack"`).
3. **≥3 shape variants** across cards (`data-shape`: square, cut-corner, arch, circle-window, ticket, torn-edge, rule-only).
4. **≥1 span or overlap**: a card spans more than one column/row, overlaps another element, or breaks the grid (`data-span`/`data-overlap`).
5. **1 focal card + 2–4 secondary cards**; secondary area 0.25–0.7× focal; no second card within 10% of focal area.
6. **≥1 floating content block** directly on the field (`data-floating`, never with `data-card`): quote, numeral, caption, annotation.
7. **One job per card**: `data-card-kind` plus one build-note sentence. No gap-filling cards, no nested cards. Fewer than 3 content cards is not a card page.
8. **Density rhythm**: Q = 1 unit + ≥50% whitespace; S = 2–3 units; D = ≥4 units or a chart/table with annotations. No three consecutive cards of one density; every D within two cards of a Q; ≥4 cards → ≥1 Q; >40% D → cut.
9. **Shape follows content**: specimen → mount/window; map → territory crop; timeline → rail; number → numeral field. Not every item is a rounded rectangle.

## Workflow

1. Declare the artifact mode and write the page job in one sentence.
2. Choose the dominant composition and the focal element.
3. Plan cards before HTML: kinds and jobs, two grid structures, three shapes, span/overlap, one floating block; verify gates 1–9 on paper.
4. Block the page in three layers: field/background, content, annotation/navigation.
5. Set the type hierarchy from `references/visual-engine/type-system.md`: one display level, one reading level, one caption level, with a real scale jump; body ≥18 px deck, ≥16 px report.
6. Place the evidence. Charts and diagrams get the largest safe area; text never crowds the data.
7. Add at most one variation device: rotated note, color block, ghost numeral, tape strip, cut corner, hand annotation. One, not five.
8. Check edges, reading path, overflow, and occlusion in the browser.
9. Run card and overflow checks at desktop and 390 px (report); fix; rerun. Layout is not done until the gates are measured.

## Density modes

- **Quiet (Q)** — one object, one sentence, ≥60% negative space.
- **Standard (S)** — title + 2–3 content blocks + foot.
- **Dense (D)** — title + chart/diagram + 3–6 supporting facts + foot; keep a clear focal point and generous internal padding.

Density is assigned per card and judged per page by gate 8. A dense page is not a license to shrink body text below the engine minimums (18 px deck, 16 px report). If it does not fit, cut content.

## Decision rules

- One focal point per page. If two elements compete, demote one.
- Body measure follows `references/visual-engine/type-system.md` §5 (`min(68ch, 34em)`); never exceed it to fill a card.
- Do not center everything. Use alignment to create tension and calm.
- Do not put text on a busy image without a field, scrim, or solid block.
- Do not use a card for every item. Rules, fields, tags, and open space carry content too.
- Keep footers consistent but not dominant.
- A deck slide never scrolls; a report never overflows horizontally at 390 px.

## QA checks

- 0 duplicate width×height card rects, or a recorded `data-card-repeat` reason.
- ≥2 grids, ≥3 shapes, ≥1 span/overlap, ≥1 `data-floating`.
- 1 focal + 2–4 secondary; focal identifiable in under 2 s.
- No nested cards, no gap-fillers; every card has a `data-card-kind` and a job.
- Density and gap rhythm: no three same in a row; D within two of Q; gaps ≤12 px and ≥40 px both present.
- No text clipped by its container or a shape; no overlap between labels, annotations, and data.
- Deck: no element outside 1600×900; title and footer clear of decorative fields; chart labels legible at final scale.
- Report: 0 horizontal overflow at 390 px; no card hidden; interactive targets ≥44×44.
- Reading order matches DOM order for keyboard and screen readers.
- Gates C4 (card variance), C5 (asymmetry), C6 (density), C8 (responsive) and C9 (no overflow) are defined in `references/visual-engine/generation-workflow.md`; a report passes them at 390 px via `scripts/audit-visual.mjs`.
- Evidence: desktop and mobile screenshots; `NOT_RUN` is never `PASS`.

## Output

```
MODE: deck | report
PAGE: id
JOB: one sentence
COMPOSITION: pattern
CARDS: n · grids [..] · shapes [..] · focal + n secondary · floating n
DENSITY: sequence (Q/S/D)
VARIATION: one device
EVIDENCE: ledger rows used
QA: rect duplicates / grids / shapes / span / overflow / contrast notes
```

## Reference loading

- `references/visual-engine/card-grammar.md` — taxonomy, variance gates, grid structures, shape recipes, responsive substitutions. Load before planning cards.
- `references/visual-engine/generation-workflow.md` — C1–C10 / A1–A10 gates, two-round review, verdict policy. Load before declaring a layout done.
- `references/visual-engine/type-system.md` — role sizes, type-system ids, body minimums. Load when setting the scale.
- `references/visual-engine/background-systems.md` — section fields and readability. Load only when the section background is in scope.
- `references/layout-patterns/catalog.md` — composition patterns. Load for pattern selection, not as a checklist.

Load one file at a time; stop when the decision is answerable.

## Anti-patterns

- Title + three equal rounded cards, repeated.
- Everything centered and equally weighted.
- A chart shrunk to make room for decorative text.
- Body text below the engine minimums to fit too much content.
- A card grid where a table, timeline, or diagram would explain better.
- All-1×1 bento; stretched rows that equalize card heights; one rounded rectangle and one ratio for every image.
- Decorative shapes that cross text; nested cards; cards that exist only to fill a gap.
- Mobile as identical stacked rectangles, or a report with horizontal overflow.
