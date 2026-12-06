# Editorial Magazine

A narrative, typography-rich style borrowed from long-form print: strong art direction, serif display, generous margins, and a conversation between image, headline, and caption.

## Signature traits

- A serif display face against a neutral sans for body and labels.
- Asymmetric editorial grid with a wide outer margin for captions/pull quotes.
- Full-bleed photography alternating with quiet text spreads.
- Hairline rules, drop caps (sparingly), folios, and section markers.
- Color used as an editorial voice: one warm accent plus ink and paper.
- Content arranged as a "spread", not a dashboard.

## Palette strategy

- ground `#F6F1E7` warm paper; surface `#FFFDF8`
- ink `#171412`; muted `#6F675C`
- accent `#C2452D` brick red; secondary `#2F5D50` deep green
- support `#D8C9AE` sand; `#8A7B67` taupe
- avoid: pure white + pure black (harsh on projector), neon, glass effects

## Type strategy

- Display: Fraunces, Playfair Display, or Source Serif 4.
- Text: Inter, Source Sans 3, or Work Sans.
- Labels: IBM Plex Mono for metadata, kickers, folios.
- CJK: "Source Han Serif SC"/"Noto Serif SC"/"Songti SC" for display; "Source Han Sans SC"/"PingFang SC" for body.
- Scale ratio 1.333–1.414; display 80–140 px, deck 44–56 px, body 24–28 px, caption 16–18 px.
- Display line-height 1.02–1.1; body 1.55–1.7.

## Composition grammar

- 12-column grid, text block 1–7, image 8–12 or full bleed.
- Headline can overlap the image edge by 8–24 px for editorial tension.
- Caption sits in the outer margin, aligned to the image's top edge.
- Pull quote occupies 4–6 columns with 40–60 px type and a rule above.
- Alternate dense spread → quiet spread to create page-turning rhythm.

## Imagery / graphic language

- Documentary, reportage, or studio still life with a warm grade.
- Images may be cropped into circles/arches only when the subject supports it; no default blob masks.
- Infographics adopt editorial conventions: small caps labels, leader lines, source notes.
- Textures: subtle paper grain (2–4% opacity), never a full-screen noise overlay.

## Motion language

- Page-turn metaphor: 500–700 ms masked wipes or 40 px vertical drifts.
- Headline and image enter as a pair, then caption 120 ms later.
- Pull quotes fade with a slight scale (0.98→1) over 400 ms.
- Avoid bouncy or elastic easing; use cubic-bezier(0.22, 1, 0.36, 1).

## Best-fit content

Research features, cultural/institutional presentations, product stories with craft, founder letters, long-form case studies, annual reviews.

## Avoid when

- The deck is a rapid technical defense with many charts.
- The audience needs dense tables or live dashboards.
- Content is highly quantitative with no narrative frame.

## Proven combinations

- **Editorial + Data Visualization**: magazine layout with one hero chart and marginal annotations.
- **Editorial + Scientific Journal**: serif display, journal figures, captions in margins; strong for research narratives.
- **Editorial + Premium Product**: large product stills, warm paper, restrained accent; strong for brand launches.

## Anti-patterns

- Serif display + centered body + rounded cards = "boutique template".
- Too many rules and folios → simulated print clutter.
- Drop cap on every slide.
- Low-contrast beige text on beige ground; verify projection contrast.
- Stock photography with no relationship to the claim.

## Implementation checklist

- [ ] Serif display used for headlines only; body stays sans for screen reading.
- [ ] Outer margin reserved for captions and section metadata.
- [ ] One full-bleed image per 3–5 slides, not every slide.
- [ ] Caption-source line present on every data image.
- [ ] Paper grain ≤4% opacity and disabled in reduced-motion/print.
- [ ] Line length 45–75 characters for body.
- [ ] Headline/image overlap tested at 1280×720 and projector contrast.
