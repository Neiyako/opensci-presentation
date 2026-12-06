---
name: layout-engine
description: Composes individual slides on a fixed 1600x900 canvas with a dominant composition, hierarchy, grid, density mode, focal point, and one deliberate variation. Chooses from 30 layout patterns without repeating the same card grid. Use when building or fixing a slide. Triggers: "排版", "这一页怎么排", "layout", "slide composition", "页面太乱", "页面太空", "overflow", "hierarchy". Not for choosing the deck-wide style (use art-direction) or for charts (use scientific-visualization).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Layout Engine

## Role

Give every slide one dominant composition that expresses its job. Layout is not decoration; it is the argument's spatial form.

## Canvas contract

- Logical canvas: 1600×900.
- Default margins: 56–64 px; editorial pages may use 44 px; dense technical pages may use 48 px.
- Grid: 12 columns, 24 px gutters. Dense pages may use 8 columns.
- Type is sized in logical pixels; the whole canvas scales with a single transform.
- Keep HUD/navigation outside the canvas.
- Never reflow the presentation into a phone layout. Provide a fit-to-viewport scale instead.

## Layout selection

Pick by the slide's job:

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

Avoid using the same composition for three consecutive slides.

## Workflow

1. Write the slide's job in one sentence.
2. Choose the dominant composition and the focal point.
3. Block the page in three layers: field/background, content, annotation/navigation.
4. Set the type hierarchy: one display element, one reading level, one caption level. Use a real scale jump.
5. Place the evidence. Charts and diagrams get the largest safe area; text never crowds the data.
6. Add one variation: a rotated note, a color block, a ghost numeral, a tape strip, a cut corner, a hand annotation. One, not five.
7. Check the edges: title, captions, and footers must not collide with the field or the fold.
8. Check the reading path: eye enters at the focal point, exits toward the next slide's question.
9. Run overflow and occlusion checks in the browser.

## Composition patterns

- **Asymmetric split**: 38/62 or 44/56, with a hard seam or a field edge; good for argument + evidence.
- **Full-bleed field**: one color or image covers the page; content floats in a safe area.
- **Editorial stack**: left-aligned title, indented body, wide right margin; good for quotes and claims.
- **Data stage**: chart occupies 60–70%, interpretation column 30–40%, source foot.
- **Diagram stage**: SVG/3D stage with labels and a detail panel; interaction optional.
- **Rail**: four to six steps across the page, with one active step enlarged.
- **Ladder**: vertical steps with numbers, good for methods and timelines.
- **Ticket/tag**: small metadata blocks, stamps, status chips; use as accents, not as the whole page.
- **Torn split**: a diagonal or torn-paper seam between two fields; use once per act.
- **Ghost numeral**: oversized outlined chapter number behind content; keep contrast low.

## Density modes

- **Quiet**: one object, one sentence, 60%+ negative space.
- **Standard**: title + 2–3 content blocks + foot.
- **Dense**: title + chart/diagram + 3–6 supporting facts + foot; keep a clear focal point and generous internal padding.

A dense slide is not a license to shrink body text below 10 px. If it does not fit, cut content.

## Decision rules

- One focal point per slide. If two elements compete, demote one.
- Body text max width: 70–78 characters for Latin, 28–34 characters for CJK.
- Minimum body size on a 1600×900 canvas: 12 px for reading text, 10 px for captions, 8 px for legal/source notes.
- Do not center everything. Use alignment to create tension and calm.
- Do not put text on a busy image without a field, scrim, or solid block.
- Do not use a card for every item. Use rules, fields, tags, and open space.
- Keep footers consistent but not dominant.
- If a slide needs a scrollbar, the composition has failed.

## QA checks

- No text clipped by its container.
- No overlap between labels, annotations, and data.
- No element outside the 1600×900 canvas.
- Title and footer do not collide with decorative fields.
- Chart labels remain legible at the final scale.
- Reading order matches DOM order for keyboard and screen readers.

## Output

```
SLIDE: id
JOB: one sentence
COMPOSITION: pattern
FOCAL: element
DENSITY: quiet | standard | dense
VARIATION: one device
EVIDENCE: ledger rows used
QA: overflow / occlusion / contrast notes
```

## Anti-patterns

- Title + three cards, repeated.
- Everything centered and equally weighted.
- A chart shrunk to make room for decorative text.
- Body text at 9 px to fit too much content.
- A card grid where a table, timeline, or diagram would explain better.
- Decorative shapes that cross text.
