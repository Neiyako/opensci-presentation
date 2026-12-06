# Cinematic Technology

A filmic register for technology: deep blacks, controlled highlights, slow camera moves, letterboxing, and a single luminous signal. It should feel like a product film, not a HUD screensaver.

## Signature traits

- Near-black grounds with layered depth (not flat black).
- One luminous accent (cyan, ice, or amber) used as a light source.
- Wide aspect composition, letterbox bars, generous negative space.
- Macro details, shallow depth of field, volumetric light.
- Minimal on-screen text; voice and image carry the story.
- Slow, deliberate motion; cuts are earned.

## Palette strategy

- ground `#07090C`; layer 1 `#0C1117`; layer 2 `#121A22`
- text `#E6EEF4`; muted `#7E8F9C`
- signal cyan `#43D9E6`; ice `#DFF1FF`; amber `#FFB454`
- warning `#FF6B4A`; steel `#A7B4BD`
- avoid: rainbow neon, multiple glow colors, purple-blue gradients

## Type strategy

- Display: Space Grotesk, Archivo, or a light extended sans at 90–150 px.
- Body: Inter or IBM Plex Sans.
- Labels: IBM Plex Mono, uppercase, 0.12em tracking.
- CJK: "Source Han Sans SC"/"PingFang SC" light/regular; display may use "Source Han Serif SC" for contrast.
- Keep type sparse; one sentence per slide is often enough.

## Composition grammar

- Letterboxed 2.39:1 content zone inside 16:9 (or use the full frame with a subtle vignette).
- Subject on one third; type in the opposite negative space.
- Foreground/midground/background separation via luminance, not blur alone.
- One detail slide per section: extreme close-up with a single mono caption.
- Data overlays are minimal: one number, one label, one line.

## Imagery / graphic language

- 3D renders or high-quality product photography with controlled rim light.
- Volumetric haze and light shafts used subtly; no fake lens flares on every slide.
- Wireframe/schematic overlays in cyan at 20–35% opacity.
- Film grain ≤3%; vignette ≤12%.
- No clip art, no flat icons.

## Motion language

- Camera moves: slow push-in (1.02→1.06 over 5–8 s), lateral parallax, rack focus.
- Transitions: cut, dip-to-black, light-leak wipe (≤500 ms).
- Text enters late and quietly (opacity + 12 px rise, 700 ms).
- Ambient motion must pause when the slide is not active.

## Best-fit content

Robotics, aerospace, automotive, semiconductors, AI infrastructure, hardware launches, technical vision films, investor teasers with a product.

## Avoid when

- The venue is bright and projection contrast is poor (dark decks wash out).
- The content is dense text or tables.
- There is no strong visual subject; cinematic style amplifies weak imagery.

## Proven combinations

- **Cinematic + Technical Blueprint**: dark filmic staging with precise schematic overlays.
- **Cinematic + Premium Product**: launch-film language with editorial typography.
- **Cinematic + Spatial Computing**: depth-driven interface storytelling.

## Anti-patterns

- Black background + cyan glow + fake HUD = generic sci-fi.
- Constant ambient animation that fights the speaker.
- Tiny gray text on black (contrast failure).
- Lens flares and particles covering the subject.
- 3D for its own sake with no interaction or informational payoff.

## Implementation checklist

- [ ] Dark ground has at least two luminance layers.
- [ ] Accent used as light/signal, not as decoration everywhere.
- [ ] Body text ≥22 px and ≥4.5:1 contrast.
- [ ] Ambient animation pauses off-slide and under reduced motion.
- [ ] 3D renders optimized; no textures >2K unless necessary.
- [ ] Letterbox/vignette does not crop critical content.
- [ ] Every cinematic element has a narrative reason.
