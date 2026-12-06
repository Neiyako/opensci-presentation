# Scientific Journal

The visual grammar of a high-impact journal: restrained color, precise typography, multi-panel figures, explicit scales, and captions that carry the conditions of the evidence.

## Signature traits

- Light paper ground, dark ink, one or two data colors.
- Sans-serif labels with a serif or humanist body for narrative text.
- Figures organized as panels (a, b, c) with consistent internal scales.
- Axis lines thin, ticks outward, gridlines minimal or absent.
- Scale bars, units, n, error definitions, and source lines always present.
- Generous white space around figures; captions directly beneath.
- No decorative icons, no shadows, no gradients except data colormaps.

## Palette strategy

- ground `#FBFAF7`; surface `#FFFFFF`
- ink `#1D1D1B`; muted `#6A6A66`
- primary data teal `#0F5C55`; secondary ochre `#B4762A`
- alert/negative `#A33A2A`; neutral series `#9AA3A0`
- extended series: `#3C6E9F`, `#7A5C8E`, `#C9A227`, `#5E7D4F`
- avoid: rainbow series unless the variable is categorical and labeled; saturated brand colors

## Type strategy

- Display/body: Source Serif 4, Charter, or Noto Serif.
- Labels/axes: Inter, IBM Plex Sans, or Helvetica.
- Mono: IBM Plex Mono for sequences, code, parameters.
- CJK: "Source Han Serif SC"/"Noto Serif SC"/"Songti SC" for body; "Source Han Sans SC"/"PingFang SC" for labels.
- Scale ratio 1.25–1.333; title 56–72 px, section 32–40 px, body 22–26 px, caption 16–18 px, axis 13–15 px.
- Body line-height 1.5–1.65; caption 1.4.

## Composition grammar

- Single-column claim slides alternate with two-column figure+caption plates.
- Panel grid: 2×2 or 1×3, shared baseline, labels top-left in bold 14–16 px.
- Figure occupies 55–75% of the content area; caption 3–5 lines max on screen.
- Put the takeaway sentence above the figure in 28–34 px; do not bury it in the caption.
- Methods diagrams use the same stroke weight and label style as figures.

## Imagery / graphic language

- Micrographs, maps, spectra, and plots as primary imagery.
- Color maps must be perceptually uniform (viridis, cividis, magma) and labeled.
- Annotation arrows 1.5 px, same color as ink, with 0.5 px white halo for legibility.
- No stock photography unless it documents the actual subject.

## Motion language

- Chart construction: axes → data → annotation, 600–900 ms total.
- Series draw-on with 80 ms stagger; number counters 400–600 ms.
- Panel reveal in reading order (a→b→c), 150 ms between panels.
- No continuous ambient motion; the data is the event.

## Best-fit content

Research results, methods, clinical/biological/physical data, grant reviews, thesis defenses, journal-club talks, evidence-heavy policy briefs.

## Avoid when

- The deck is a product pitch or brand story.
- The audience is non-specialist and needs metaphor before data.
- Content is primarily photographic or spatial.

## Proven combinations

- **Scientific Journal + Swiss**: Swiss grid and grotesque labels for a cleaner, institutional research deck.
- **Scientific Journal + Editorial**: serif narrative voice with journal figures for a feature-style science talk.
- **Scientific Journal + Data Editorial**: annotation-led charts with stronger headlines.

## Anti-patterns

- Decorative icons substituting for axis labels.
- 3D pie charts, dual y-axes without justification, truncated axes.
- Error bars with no definition; "n" omitted.
- Rainbow colormap for continuous data.
- Caption too small to read at 1280×720.
- Stock "science" imagery (blue gloved hands, floating DNA) unrelated to the work.

## Implementation checklist

- [ ] Every chart has units, n, and error definition.
- [ ] Panel labels a/b/c in a consistent position and size.
- [ ] Colormap is perceptually uniform and labeled with a colorbar.
- [ ] Caption includes condition + source; source line present.
- [ ] Axis text ≥13 px at 1600×900; line weight ≥1 px.
- [ ] Figure and caption stay within the same grid column group.
- [ ] No fabricated values; synthetic data explicitly labeled.
