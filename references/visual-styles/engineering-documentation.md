# Engineering Documentation

A light, utilitarian style modeled on high-quality technical manuals: clear tables, numbered procedures, callouts, and a calm neutral palette with one safety accent. It prioritizes auditability over drama.

## Signature traits

- Light neutral ground, dark text, restrained blue/orange accents.
- Numbered sections, revision blocks, and consistent metadata.
- Tables with hairline rules and tabular numerals.
- Callout boxes for warnings, notes, and requirements.
- Photos/diagrams with dimension or measurement overlays.
- Every claim traceable to a test, spec, or source.

## Palette strategy

- ground `#F4F5F3`; surface `#FFFFFF`
- ink `#1C2321`; muted `#66706B`
- accent blue `#2D5F8A`; safety orange `#E8641B`
- success `#3F7A55`; warning `#B8860B`; error `#A33A2A`
- rules `#D7DCD8`; table stripe `#EEF1EE`
- avoid: gradients, glass, decorative color; orange is for safety/action only

## Type strategy

- Text: IBM Plex Sans, Inter, or Source Sans 3.
- Labels: IBM Plex Mono for part numbers, revisions, parameters.
- Display: IBM Plex Sans SemiBold or Archivo.
- CJK: "Source Han Sans SC"/"Noto Sans SC"/"PingFang SC"; mono fallback "Sarasa Mono SC".
- Scale ratio 1.25–1.333; title 48–64 px, section 30–36 px, body 22–26 px, table 18–22 px, label 13–15 px.
- Tabular numerals on all data.

## Composition grammar

- 12-column grid with a persistent left metadata rail (section, revision, page).
- Tables occupy full content width; header row has a 2 px top rule.
- Procedures use numbered steps with consistent hanging indents.
- Callouts sit in the right column, aligned to the step they qualify.
- One diagram per concept; avoid more than two visuals on a slide.
- Reading path: metadata rail → section title → table/procedure → callout.

## Imagery / graphic language

- Exploded diagrams, flowcharts, wiring/pipe diagrams, test setup photos.
- Annotations use leader lines and consistent 1 px strokes.
- Photos are documentary, evenly lit, with a scale reference where relevant.
- Status chips use text + color (never color alone).

## Motion language

- Step-by-step reveal for procedures (200 ms per step).
- Table rows highlight one at a time when discussing a specific row.
- Diagram callouts appear in order; no ambient motion.
- Transitions are cuts or 200 ms fades.

## Best-fit content

Engineering reviews, compliance/audit decks, test reports, SOPs, system integration plans, hardware documentation, procurement briefs.

## Avoid when

- The goal is inspiration or brand emotion.
- The audience is a general public with no tolerance for tables.
- The deck will be delivered as a live performance with heavy motion.

## Proven combinations

- **Engineering Documentation + Technical Blueprint**: light documentation with dark schematic plates.
- **Engineering Documentation + Swiss**: strict grid and type discipline for a formal review.
- **Engineering Documentation + Data Editorial**: tables plus annotated evidence charts.

## Anti-patterns

- Dense table with 8 pt text; split or aggregate instead.
- Color-only status encoding.
- Inconsistent units or significant figures.
- Decorative icons in every section header.
- Mixing design targets with measured values without labels.
- Overly branded palette in a compliance document.

## Implementation checklist

- [ ] Metadata rail present and consistent on all content slides.
- [ ] Tables use tabular numerals and right-aligned numerics.
- [ ] Status always has a text label.
- [ ] Units and significant figures consistent across slides.
- [ ] Callout types visually distinct but within one accent system.
- [ ] Print/grayscale legibility verified.
- [ ] Every requirement numbered and testable.
