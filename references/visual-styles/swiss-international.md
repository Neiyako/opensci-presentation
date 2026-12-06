# Swiss International Style

A grid-first, typography-led approach derived from 1950s Swiss graphic design: objective hierarchy, asymmetric layouts, sans-serif type, and meaning carried by scale and position rather than decoration.

## Signature traits

- Strict mathematical grid (12 or 16 columns), asymmetric placement.
- Flush-left, ragged-right text; no justification rivers.
- One or two type families, often a single grotesque at multiple weights.
- Large negative space used as structure, not background.
- Photography cropped hard and aligned to grid lines.
- Color as signal: one accent against near-neutral ground.
- Rules (hairlines) used to define zones, not to decorate.

## Palette strategy

- ground `#F2F0EB` warm paper; surface `#FFFFFF`
- ink `#151515`; muted `#6B6862`
- accent red `#E2231A` (classic signal); alternative blue `#1F4E9C` or black-only
- secondary olive `#5E6653`, warm gray `#B9B4A8`
- avoid: more than one saturated accent, gradients, soft shadows

## Type strategy

- Display/text: Inter, Helvetica Neue, Neue Haas Grotesk (licensed), or Archivo.
- Mono for labels: IBM Plex Mono or JetBrains Mono.
- CJK fallback: "Source Han Sans SC", "Noto Sans SC", "PingFang SC", sans-serif.
- Scale ratio 1.414 or 1.5; display 96–160 px, body 24–28 px, labels 14–16 px uppercase with 0.08em tracking.
- Weight contrast: 700 display / 400 body; avoid more than three weights.

## Composition grammar

- 12-column grid with a strong left text axis at column 1.
- Hero type spans 6–8 columns, never centered by default.
- Image bleeds on one edge and aligns its subject to a column.
- One element per slide breaks the grid deliberately (a number, a crop, a rule).
- Reading path: top-left entry, horizontal headline, then a short vertical support column.

## Imagery / graphic language

- Documentary or product photography with neutral color grading.
- Duotone acceptable if it reinforces a single accent.
- Diagrams as flat vector with 1 px rules, no gradients.
- Icons rare and geometric; no illustrative icon sets.

## Motion language

- Cuts over transitions; 180–240 ms opacity/position moves.
- Text enters by line with 40–60 ms stagger, no bounce.
- Color wipes only at chapter boundaries.
- Easing: cubic-bezier(0.2, 0, 0, 1); no spring.

## Best-fit content

Architecture and design reviews, institutional reports, scientific overviews, brand systems, data-led arguments, portfolio decks.

## Avoid when

- The subject needs warmth, craft, or narrative intimacy.
- The content is a dense multi-panel scientific figure requiring captions and panel labels (use Scientific Journal).
- The audience expects spectacle (product launch).

## Proven combinations

- **Swiss + Scientific Journal**: Swiss grid and type discipline with journal figure panels; use for research strategy decks.
- **Swiss + Technical Blueprint**: Swiss typography on a dark technical ground; use for engineering leadership reviews.
- **Swiss + Editorial**: Swiss grid with a serif display for cultural/institutional decks.

## Anti-patterns

- Centering everything "to be clean".
- Using a 12-column grid and then ignoring it for decoration.
- Helvetica at one weight everywhere → no hierarchy.
- Red accent on every slide → nothing is signal.
- Fake Swiss with thin gray lines and huge empty margins but no content structure.

## Implementation checklist

- [ ] Grid defined as CSS variables (`--grid-cols`, `--gutter`, `--margin`).
- [ ] Text axis x-position identical across content slides.
- [ ] Type scale locked to one ratio; no arbitrary sizes.
- [ ] One accent per slide; accent tied to a semantic role.
- [ ] All images share crop ratio and alignment logic.
- [ ] Rules are 1 px and use the muted color, not black.
- [ ] Thumbnail test: focal element survives blur.
