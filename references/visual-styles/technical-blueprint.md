# Technical Blueprint

A dark, precision-drawn style derived from engineering drawings: gridded ground, thin luminous strokes, dimension lines, callouts, and monospaced labels. It should feel measured, not "sci-fi".

## Signature traits

- Deep navy/near-black ground with a faint engineering grid.
- 1 px strokes; circles, arcs, leader lines, dimension arrows.
- Monospaced uppercase labels with units and tolerances.
- Cutaway, exploded, and orthographic views.
- Sparse signal color for active paths, warnings, or measured quantities.
- Coordinates/section markers in the margins (A1, B2, Ø, Δ).

## Palette strategy

- ground `#07131F`; panel `#0B1B2A`
- grid `rgba(95, 170, 200, 0.10)`; grid-major `rgba(95, 170, 200, 0.18)`
- text `#DCE8EC`; muted `#7290A0`
- signal cyan `#5FD4E8`; amber `#FFB454`; warning red `#FF5D5D`
- secondary steel `#A7B8C2`; structural blue `#2C6E8F`
- avoid: purple gradients, neon magenta, glow on every element

## Type strategy

- Labels: IBM Plex Mono or JetBrains Mono, 14–18 px, uppercase, 0.08–0.14em tracking.
- Display: Space Grotesk or Archivo for headlines; engineering titles may be all-caps with wide tracking.
- Body: IBM Plex Sans or Inter.
- CJK: "Source Han Sans SC"/"Noto Sans SC"/"PingFang SC"; mono labels may fall back to "Sarasa Mono SC".
- Scale ratio 1.333; title 64–90 px, section 36–44 px, body 22–26 px, label 13–16 px.

## Composition grammar

- 16-column technical grid; place objects on intersections.
- Central object/hierarchy with dimension lines extending into margins.
- Callout labels connected by 1 px leaders with a 4 px dot terminus.
- Margin blocks for revision, scale, units, and sheet number.
- One active subsystem highlighted in cyan; everything else steel at 60% opacity.
- Reading path: object first, then callouts clockwise, then the claim.

## Imagery / graphic language

- Vector line art, orthographic and isometric projections.
- Real CAD/3D renders are acceptable if edges are clean and lighting neutral.
- No photographic textures; no soft shadows.
- Hatching at 45° for cut surfaces, 0.5 px line spacing at 1600×900.
- Diagrams animate by drawing strokes, not by fading blocks.

## Motion language

- Plotter draw-on: stroke-dashoffset over 700–1200 ms, 20 ms stagger per path.
- Scan line across a schematic (600 ms) to reveal a measured layer.
- Exploded-view translation along part axes, 500 ms, ease-out.
- Numbers count with mono tabular figures.
- No bouncy easing; use linear or cubic-bezier(0.2, 0, 0, 1).

## Best-fit content

Robotics, mechanical/electrical systems, infrastructure, aerospace, manufacturing, system architecture, technical due diligence, engineering defenses.

## Avoid when

- The audience is non-technical and needs emotion first.
- The content is financial or editorial with no system to draw.
- The deck will be printed in low-quality grayscale (dark grounds fail).

## Proven combinations

- **Blueprint + Cinematic Technology**: dark technical drawings with camera-like transitions; strong for robotics reveals.
- **Blueprint + Swiss**: dark grid with strict grotesque hierarchy; strong for engineering leadership.
- **Blueprint + Data Editorial**: schematic plus annotated measurement charts.

## Anti-patterns

- Glow on every line → illegible "HUD" costume.
- Fake dimensions with no units or meaning.
- Cyan + magenta neon gradients unrelated to the system.
- Decorative gear/circuit icons.
- Grid so strong it competes with content; keep ≤18% opacity.
- Tiny mono labels below 13 px at 1600×900.

## Implementation checklist

- [ ] Grid lines ≤18% opacity; major/minor distinction.
- [ ] All strokes 1–1.5 px at 1600×900; active path 2 px.
- [ ] Every callout has a leader line, label, and unit where applicable.
- [ ] One active signal color; inactive elements ≤60% opacity.
- [ ] Text contrast ≥4.5:1 on the dark ground.
- [ ] Draw-on animations respect reduced motion and clean up on slide exit.
- [ ] Technical claims are labeled as design targets vs. measured results.
