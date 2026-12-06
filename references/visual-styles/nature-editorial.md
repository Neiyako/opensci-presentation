# Nature-Inspired Editorial

A style that borrows the visual confidence of a science feature magazine: large documentary imagery, a bold serif/sans mix, and color drawn from the natural subject rather than a brand palette.

## Signature traits

- Immersive nature/field photography, often full-bleed.
- A high-contrast serif headline over or beside the image.
- Earth-derived color: mineral, botanical, sky, water.
- Maps, field notes, specimen labels, and data plates treated as editorial objects.
- Frequent use of a thin caption rule and small-caps metadata.
- Tactile textures: paper, sediment, rock, foliage — used at low intensity.

## Palette strategy

- ground `#EDE6D6` sand; surface `#F7F2E7`
- ink `#15201D` deep forest ink; muted `#5E6A61`
- accent `#D95D39` coral/clay; secondary `#0B4F6C` deep water
- support `#8FA58A` sage; `#C9B47E` dry grass
- dark variant ground `#0F1A18`, text `#EDE6D6`, accent `#E9865B`
- avoid: pure black grounds with neon; synthetic blue-purple gradients

## Type strategy

- Display: Fraunces, Playfair Display, or Source Serif 4 at high optical size.
- Text: Source Sans 3, Work Sans, or Inter.
- Labels: IBM Plex Mono small caps for coordinates, dates, species names.
- CJK: "Source Han Serif SC"/"Noto Serif SC" display; "Source Han Sans SC"/"PingFang SC" body.
- Scale ratio 1.5 for display contrast; display 100–160 px, body 24–28 px, caption 16–18 px.

## Composition grammar

- Full-bleed image with headline in the lower-left third, using a subtle gradient scrim only for legibility.
- Image + marginal field notes (coordinates, elevation, date) in the outer column.
- Maps as full plates with a thin graticule and a scale bar.
- Alternate immersive image slides with quiet data plates on paper.
- Use diagonal landform lines or horizon lines as natural composition guides.

## Imagery / graphic language

- Real field photography or scientifically accurate illustration; no generic "nature" stock if the subject is specific.
- Duotone or muted grade to unify mixed sources.
- Specimen illustrations with hand-drawn line quality and labels.
- Data overlays drawn in one accent color, not rainbow.

## Motion language

- Slow parallax on full-bleed images (8–20 px over 800 ms).
- Mask reveals following a horizon or contour line.
- Caption/field-note stagger 80 ms after the image settles.
- Avoid fast cuts; this style breathes (600–1000 ms transitions).

## Best-fit content

Climate/earth science, ecology, conservation, agriculture, travel/expedition stories, sustainability strategy, natural-product brands.

## Avoid when

- The subject has no visual or spatial dimension.
- The venue is a fast technical defense with dense charts.
- Image rights cannot be cleared; do not fake fieldwork with stock.

## Proven combinations

- **Nature Editorial + Scientific Journal**: immersive opener, then rigorous figure plates.
- **Nature Editorial + Data Editorial**: field imagery with annotation-led charts.
- **Nature Editorial + Swiss**: restrained grid and grotesque labels for an institutional report.

## Anti-patterns

- Generic waterfall/forest stock standing in for a specific site.
- Greenwash palette (leaf green + white) with no evidence.
- Headline over a busy image with no scrim or safe area.
- Too many textures (paper + grain + watercolor) → scrapbook.
- Decorative compass/leaf icons.

## Implementation checklist

- [ ] Every image identifies the actual place/subject in the caption.
- [ ] Headline contrast over imagery ≥4.5:1 (test the exact crop).
- [ ] One accent color across data and labels.
- [ ] Field metadata (place, date, coordinates) present where relevant.
- [ ] Image compression: AVIF/WebP, ≤400 KB for full-bleed at 1920 px.
- [ ] Reduced-motion disables parallax.
- [ ] Credit/license recorded for every asset.
