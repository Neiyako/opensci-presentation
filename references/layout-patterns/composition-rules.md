# Composition Rules

## 1. Choose layout from content, not from sequence

Build a content inventory before layout:

| Field | Example |
|---|---|
| narrative job | prove the intervention reduced decay |
| evidence form | comparison over time |
| number of evidence units | 1 primary + 2 controls |
| spatial logic | none |
| required interaction | hover a series to inspect values |
| reading time | 45 s |

Then select from the matrix in `catalog.md`. Never start from "what did the last slide look like?".

## 2. Focal structure audit

Tag each slide with a structure code:

- `F1` center focal
- `F2` left focal
- `F3` right focal
- `F4` full bleed
- `F5` panel grid
- `F6` top band
- `F7` bottom band
- `F8` radial/diagram
- `F9` split pair

Rules:

1. No three consecutive slides with the same `F` code.
2. A section (4–6 slides) uses at least two different `F` codes.
3. Chapter dividers count as a reset, not as content diversity.
4. Two consecutive `F5` (panel grid) slides must differ in panel count or primary panel position.

Color changes do not count as layout diversity.

## 3. Density audit

Tag `Q` / `S` / `D`. Rules:

- No three `D` in a row.
- Every `D` slide is followed or preceded by `Q` or `S` within two slides.
- A 15-slide deck has 3–5 `Q` slides, 2–4 `D` slides, the rest `S`.
- If more than 40% of slides are `D`, cut content or split slides.

## 4. Alignment system

Pick one alignment logic per deck and keep it:

- **Column axis** (editorial/Swiss): all text starts on one of two x-positions.
- **Center axis** (ceremonial): only for display statements; body stays left-aligned.
- **Object axis** (technical): elements align to the subject's geometry.
- **Band axis** (data): charts align to a shared plot area.

Mixed axes are allowed only at chapter boundaries, and only one shift per boundary.

## 5. Grid construction for 1600×900

```css
:root {
  --margin: 96px;
  --gutter: 24px;
  --cols: 12;
  --content-w: calc(1600px - 2 * var(--margin));
  --col-w: calc((var(--content-w) - 11 * var(--gutter)) / 12);
}
```

- Use 12 columns for editorial/data, 16 for technical, 8 for brutalist.
- Subgrid for panel internals so captions share baselines.
- Keep a 72–96 px outer margin; reserve the bottom 88 px for HUD.
- Snap images to column edges or full bleed; avoid arbitrary offsets.

## 6. Repetition with variation

Repeat:

- type families, scale ratios, weights
- color roles and semantic mapping
- margins, gutters, HUD position
- motion durations/easings per transition type
- caption style and source-line format

Vary:

- focal structure and focal count
- density
- image scale (full bleed vs. inset vs. detail crop)
- ground value within a chapter arc
- which element is the "one loud thing"

## 7. Section-level rhythm

A section of 4–6 slides:

1. **Divider** (Q) — question, not label.
2. **Claim** (Q/S) — one sentence.
3. **Evidence** (D) — the main plate.
4. **Explanation** (S) — mechanism or annotation.
5. **Qualification** (S/Q) — limits, controls, uncertainty.
6. optional **Synthesis** (S) — what changes.

Do not put two evidence plates back-to-back without an interpretive slide between them.

## 8. Thumbnail test

Export all slides at 320×180, grayscale them, and inspect:

- Is there one dark/attractive mass per slide?
- Do three consecutive thumbnails have different silhouettes?
- Are chapter breaks obvious?
- Does any slide look empty in a way that reads as unfinished?
- Does any slide look so dense that it reads as gray noise?

Fix composition before fixing color. Color cannot rescue a shapeless slide.

## 9. Print/PDF check

- Light grounds survive printing; dark grounds may not.
- Provide a print variant that maps dark grounds to paper and keeps accent semantics.
- Avoid relying on hover-only annotations for the printed version; provide an expanded caption.
- Check that 16:9 print pages do not crop at the 5 mm printer margin.

## 10. Sign-off checklist

- [ ] Every slide has a named focal structure.
- [ ] No three same-structure or same-density slides in a row.
- [ ] Alignment axis consistent within sections.
- [ ] Margins/HUD consistent; no content in the bottom 88 px.
- [ ] One loud element per slide; hierarchy survives blur.
- [ ] Chapter rhythm: divider → claim → evidence → explanation → qualification.
- [ ] Print variant considered for dark slides.
