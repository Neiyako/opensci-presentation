# Brutalism

Raw, structural, intentionally unpolished. Brutalist decks expose the mechanism — grids, borders, default type, data tables — and use scale and collision instead of decoration.

## Signature traits

- Thick black borders (3–6 px), hard edges, no shadows or gradients.
- Monospace or grotesque type at extreme sizes.
- Colliding elements, visible grid, awkward-but-deliberate crops.
- High-contrast palette: black/white plus one raw signal color.
- Text as texture: repeated words, oversized numbers, exposed labels.
- Asymmetry and imbalance used for tension.

## Palette strategy

- ground `#FFFFFF` or `#F0F0EC`; ink `#000000`
- signal yellow `#FFDD00`; link blue `#0000EE`; alarm red `#FF2A00`
- concrete gray `#B8B8B2`; acid green `#C6FF00` (use once)
- dark variant: ground `#0A0A0A`, text `#F2F2F2`, signal `#FFDD00`
- avoid: pastel palettes, soft shadows, glass, rounded corners (unless a single ironic exception)

## Type strategy

- Display: Archivo Black, Space Grotesk Bold, or a system grotesque at 120–220 px.
- Body: IBM Plex Mono or Inter.
- Labels: uppercase mono with 0.06em tracking.
- CJK: "Smiley Sans 得意黑" for display when available; "Source Han Sans SC"/"PingFang SC" heavy for body; mono fallback "Sarasa Mono SC".
- Few sizes, extreme jumps: 180 / 48 / 20 / 14 px. No middle sizes.

## Composition grammar

- 8-column grid with visible hairline or thick rules.
- Elements pushed to edges; deliberate overcrowding or deliberate void.
- Headline may be cropped by the canvas edge.
- Tables and lists presented raw, with visible row numbers.
- One element rotated 1–3° only if it strengthens the statement; not as a gimmick.
- Reading path can be intentionally confrontational but must remain traceable.

## Imagery / graphic language

- Halftone, photocopy, scanned paper, low-fi screenshots.
- Images with visible dithering or harsh threshold.
- Diagram lines thick and unrefined; annotations in mono.
- Icons replaced by labels or oversized glyphs.

## Motion language

- Abrupt cuts (80–120 ms), hard wipes, no easing curves.
- Text slams into place (translate 20 px, 90 ms, linear).
- Occasional inversion flash (≤80 ms) at a chapter change; never more than twice per deck.
- No parallax, no float, no ambient motion.

## Best-fit content

Design/culture critiques, experimental portfolios, hackathons, manifestos, data-journalism with an attitude, technical postmortems.

## Avoid when

- The audience is corporate/institutional and expects polish.
- The content is a medical or safety-critical briefing.
- The deck must be readable at a distance in a bright room with low contrast tolerance.

## Proven combinations

- **Brutalism + Data Editorial**: raw tables and one loud highlight; strong for investigative data stories.
- **Brutalism + Technical Blueprint**: exposed system diagrams with mono labels.
- **Brutalism + Swiss**: strict grid with brutal scale and one signal color.

## Anti-patterns

- Random rotation and stickers = fake brutalism.
- Unreadable black-on-black "edge".
- Thick borders on every element → visual noise.
- Using brutalism to excuse poor alignment or missing content.
- More than one signal color.

## Implementation checklist

- [ ] Border widths consistent (one value).
- [ ] Contrast ≥7:1 for body, ≥4.5:1 for display.
- [ ] No shadows, gradients, or blur unless conceptually justified.
- [ ] Extreme scale jumps intentional and consistent.
- [ ] Signal color used ≤2 times per slide.
- [ ] Text remains selectable and accessible (not baked into images).
- [ ] Motion is abrupt and reduced-motion safe.
