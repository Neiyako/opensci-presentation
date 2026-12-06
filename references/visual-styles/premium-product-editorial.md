# Premium Product Editorial

Luxury-adjacent product storytelling: warm neutrals, macro material detail, oversized editorial type, and ruthless restraint. Premium is conveyed by proportion and craft — never by gold gradients or fake gloss.

## Signature traits

- Warm off-black or bone ground; cream text; one saturated signature accent.
- Extreme close-ups of materials, edges, and mechanisms.
- Oversized serif or grotesque headlines with tight leading.
- Sparse copy; one idea per frame.
- Generous margins and asymmetric product placement.
- Subtle grain and natural shadows; no artificial bevels.

## Palette strategy

- ground `#101010`; surface `#1A1917`; cream `#F4EFE6`
- muted `#B8AFA1`; stone `#7C7468`
- signature vermillion `#E8552F`; secondary olive `#6F7A5A`
- light variant: ground `#F3EDE2`, ink `#141311`, accent `#C9452A`
- metallic `#C9B99A` used only for actual material references
- avoid: gold gradients as a default, glossy black plastics, rainbow accents

## Type strategy

- Display: Fraunces, Playfair Display, or Instrument Serif at 100–180 px.
- Text: Inter or Work Sans at 22–26 px.
- Labels: IBM Plex Mono uppercase 0.12em.
- CJK: "Source Han Serif SC"/"Songti SC" for display; "Source Han Sans SC"/"PingFang SC" body.
- Tight display leading 0.95–1.02; body 1.5–1.65.
- One editorial italic accent word is allowed per deck.

## Composition grammar

- Product occupies 45–70% of the frame, often cropped by the edge.
- Headline in the opposite third, baseline-aligned to a product feature.
- One detail slide per feature: macro image + one line + one spec.
- Specs presented as a quiet mono table, not badges.
- Alternate dark and bone grounds between chapters for pacing.
- Reading path: product silhouette → headline → single spec/caption.

## Imagery / graphic language

- Studio photography or physically based 3D renders with soft key light.
- Materials must read: brushed metal, matte ceramic, woven textile, glass.
- Shadows soft and directional; one light source logic per scene.
- No floating UI cards over product renders.
- Diagrams only when explaining mechanism; keep them thin and monochrome.

## Motion language

- Slow reveal: product slides 20–40 px and settles over 900–1200 ms.
- Shared-element transition from full product to detail crop.
- Specular highlight sweeps only on actual material surfaces.
- Type fades late, no bounce; easing cubic-bezier(0.16, 1, 0.3, 1).
- One hero motion moment per deck; everything else is quiet.

## Best-fit content

Hardware/product launches, premium brand decks, design reviews, luxury/consumer goods, architecture, fashion-tech, investor teasers for physical products.

## Avoid when

- The product has no visual/craft dimension.
- The audience needs dense technical evidence more than atmosphere.
- Image quality is low; the style exposes poor assets.

## Proven combinations

- **Premium Product + Editorial**: magazine-style product feature with serif authority.
- **Premium Product + Cinematic**: launch-film pacing with macro detail.
- **Premium Product + Swiss**: restrained grid and grotesque for a design-system-led brand.

## Anti-patterns

- Gold + black + serif = generic luxury costume.
- Glossy bevels, fake reflections, drop shadows on product cutouts.
- Headline in a "premium" script font with poor legibility.
- Too many product angles on one slide.
- Specs as decorative badges with no units.

## Implementation checklist

- [ ] Product imagery ≥2000 px on the long edge for macro crops.
- [ ] One light direction across all renders/photos.
- [ ] Palette ≤4 core colors; accent used once per slide.
- [ ] Display type has tight leading and optical alignment.
- [ ] Specs include units and are legible at 1280×720.
- [ ] No stock luxury clichés unless the subject demands them.
- [ ] Motion is slow, optional, and reduced-motion safe.
