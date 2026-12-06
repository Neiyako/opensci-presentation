# Spatial Computing

A depth-first interface aesthetic: layered planes, z-axis navigation, gaze/gesture affordances, and typography that behaves like an object in space. Translucency is allowed only when it expresses real layering.

## Signature traits

- Multiple depth planes with clear figure/ground separation.
- Soft directional light and contact shadows that define z-order.
- Spatial typography: text anchored to planes, not floating arbitrarily.
- Restrained chrome; controls appear near the point of interaction.
- Cool neutral ground with one spectral accent.
- Motion follows camera/parallax logic, not page transitions.

## Palette strategy

- ground `#0B0D12`; layer 1 `#121722`; layer 2 `#1A2130`
- text `#E8EDF2`; muted `#8D99A8`
- accent mint `#7CF2C8`; secondary ember `#FF8A5B`
- glass tint `rgba(210, 230, 255, 0.08)`; border `rgba(210, 230, 255, 0.16)`
- light variant: ground `#EDF0F2`, ink `#10151C`, accent `#0E8F72`
- avoid: random glass cards; multiple neon accents; floating orbs with no depth logic

## Type strategy

- Display: Space Grotesk or a light extended sans at 80–140 px.
- Body: Inter at 22–26 px.
- Labels: IBM Plex Mono uppercase 0.1em.
- CJK: "Source Han Sans SC"/"PingFang SC"; display may use "Source Han Serif SC" for editorial contrast.
- Text on planes gets a subtle shadow only when it improves separation.

## Composition grammar

- Define 3 depth layers explicitly: background field, content plane, foreground annotation.
- Use scale + blur + luminance to encode distance (blur ≤2 px at rear plane).
- One interactive object per slide with clear affordance (ring, hover state, label).
- Controls dock to the object they affect, not to the screen edge.
- Parallax between layers 8–24 px, tied to pointer or scroll.
- Reading path: focal plane → foreground label → background context.

## Imagery / graphic language

- 3D objects, point clouds, spatial maps, layered UI panels.
- Translucency reserved for overlap; opaque surfaces for primary content.
- Grid/ground plane recedes with perspective; no infinite neon grid cliché.
- Icons are thin-line and only appear on interactive targets.
- Depth-of-field used sparingly to establish focus.

## Motion language

- Camera dolly/parallax on pointer (damped, ≤24 px).
- Planes slide in z (translateZ -40→0) with 500–700 ms ease-out.
- Focus transitions: rear plane blurs 0→2 px as front plane sharpens.
- Selection: object lifts 6–10 px with a contact shadow.
- All motion pauses off-slide; reduced motion flattens to opacity.

## Best-fit content

XR/spatial products, interface concepts, 3D data, architecture, digital twins, AI agents with spatial metaphors, hardware+software ecosystems.

## Avoid when

- Content is linear text or dense tables.
- The audience is projected in a bright room (dark translucency fails).
- Interaction cannot actually be implemented; fake spatial UI erodes trust.

## Proven combinations

- **Spatial + Cinematic Technology**: deep staging with filmic light.
- **Spatial + Technical Blueprint**: spatial system maps with engineering labels.
- **Spatial + Premium Product**: product as object in a staged environment.

## Anti-patterns

- Glassmorphism cards over gradient blobs with no z-logic.
- Parallax on every element → nausea.
- Tiny text on a tilted plane.
- Fake cursor/gesture UI that does nothing.
- More than two depth planes competing for focus.

## Implementation checklist

- [ ] Depth layers named and consistently ordered.
- [ ] Translucency only where overlap must be read.
- [ ] Rear-plane blur ≤2 px and disabled under reduced motion.
- [ ] Pointer parallax damped and disabled on touch/reduced motion.
- [ ] Interactive targets ≥44 px with visible focus states.
- [ ] Text contrast tested on the darkest and lightest plane.
- [ ] 3D/point-cloud assets budgeted (<5 MB compressed per scene).
