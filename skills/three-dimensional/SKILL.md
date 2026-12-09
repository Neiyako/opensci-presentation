---
name: three-dimensional
description: Builds meaningful 3D in presentations: product models, exploded assemblies, spatial diagrams, camera choreography, labels, lighting, performance, and static fallbacks. Use when 3D clarifies spatial structure or scale, not as decoration. Triggers: "3D", "three.js", "模型", "爆炸图", "空间结构", "camera", "WebGL", "立体". Not for general motion (use motion-design) or runtime disposal (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Three-Dimensional

## Role

Use 3D when the audience must understand space, scale, assembly, or a viewpoint that 2D cannot show. 3D that only rotates is decoration.

## When 3D earns its place

- A physical product or machine with parts and tolerances.
- An exploded assembly that explains how components relate.
- A spatial field: sensor coverage, site layout, volume, orbit.
- A camera move that reveals a scale relationship.
- An interaction where the audience orbits or selects a part.

Do not use 3D for abstract concepts, decorative blobs, or a logo animation.

## Scene design

- One subject, one viewpoint story.
- Define the camera path: establishing → detail → return, or a fixed view with object states.
- Use real proportions when the subject is physical; otherwise state stylization.
- Build procedural geometry when assets are unavailable; label it as schematic.
- Keep the palette tied to the deck's art direction: material colors, light temperature, background field.
- Use light to separate layers; avoid uniform studio lighting that flattens depth.

## Materials and light

- Prefer a few distinct materials (matte body, metal, glass, emissive accent) over many.
- Use environment or hemisphere light for readability; add one directional key light.
- Use emissive accents sparingly for status or focus.
- Avoid excessive bloom, reflections, or post-processing on a presentation screen.
- Match the background to the slide field so the canvas does not look pasted on.

## Labels

- Use CSS2D or HTML overlays for readable labels; do not bake text into geometry.
- Keep labels anchored to parts, with leader lines where needed.
- Avoid label collisions; hide secondary labels when the camera moves away.
- Labels must remain legible at the final scale.
- Selected part labels get a state distinct from color alone.

## Camera and interaction

- Orbit controls: limit polar angle, damping, and zoom range.
- Provide a reset control.
- Auto-rotate only when the object is the subject and the audience is listening; stop on interaction.
- Interaction: select part, explode/collapse, toggle layer, play path.
- Keyboard alternatives for essential interactions.
- Provide a hint that the scene is interactive.

## Performance

- Renderer pixel ratio capped at 2; 1 on low-power.
- Geometry and material reuse; dispose on leave.
- Limit draw calls; merge static meshes where practical.
- Pause rendering when the slide is not visible.
- Provide a reduced-quality mode: fewer particles, no post-processing.
- Test on a mid-range laptop, not only a developer machine.

## Fallback

- Detect WebGL support; if unavailable, show a rendered static image or a 2D schematic with the same labels.
- For print, use a static snapshot or a high-resolution render committed as an asset.
- For reduced motion, show a fixed camera and final state.

## Workflow

1. Write the spatial question the scene answers.
2. Block the scene in 2D first: what is in front, what is hidden, what is labeled.
3. Build the model or procedural geometry.
4. Set the camera and light for the first readable frame.
5. Add labels and interaction; verify occlusion.
6. Measure frame rate and draw calls.
7. Add fallback and print snapshot.
8. Test in the browser at 1600×900 and at the final scaled size.

## Output

```
SUBJECT: what the scene shows
QUESTION: spatial understanding it adds
MODEL: real | schematic | procedural
CAMERA: path / limits / reset
MATERIALS: list
LABELS: system + collision plan
INTERACTION: orbit / select / explode
PERF: draw calls / fps / quality mode
FALLBACK: WebGL / print / reduced motion
```

## Anti-patterns

- A rotating object with no informational job.
- Decorative particles that slow the deck.
- Text baked into geometry.
- Unbounded orbit that lets the audience get lost.
- A scene that looks pasted on because its background does not match the slide.
- No fallback when WebGL fails.
- A camera move that runs before the audience can read the first frame.
- Using 3D where a well-drawn 2D diagram would be clearer.

## ACQAS compliance

A 3-D requirement is `VERIFIED` only with: a WebGL context observed by `scripts/perf-audit.mjs`, a scene interaction that changes pixels or state (`interactions.json`), a motion probe delta, and an exercised fallback. A static image, a CSS transform, or a rotating prop with no content question cannot satisfy it. If WebGL is unavailable and the fallback works, the result is `PASSED WITH LIMITATIONS` and the fallback is disclosed; if the fallback fails, the requirement is `BLOCKED`, not passed.
