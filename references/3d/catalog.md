# 3D Presentation Catalog — 10 Patterns

3D is justified when spatial structure, assembly, or viewpoint is part of the argument. If a diagram or photograph explains it better, use that. Every 3D slide must have a static fallback and a cleanup path.

## Shared pipeline

1. **Source**: prefer GLB/GLTF (PBR, compressed with Draco or Meshopt). OBJ/STL/PLY are acceptable for engineering exports; convert offline. Keep the original file and license in `assets/models/`.
2. **Optimize**: merge static meshes, remove hidden geometry, bake textures, cap texture size at 2048² (1024² for peripheral objects), quantize where supported.
3. **Validate**: triangle count, draw calls, texture memory, bounding box, pivot/origin, up-axis (+Y), units (meters).
4. **Stage**: color-managed renderer (`outputColorSpace = SRGBColorSpace`), tone mapping (ACESFilmic or Neutral), physically plausible lights, contact shadow or ground plane.
5. **Load**: show a poster/progress indicator; initialize during slide mount, reveal only when the first frame is ready.
6. **Dispose**: cancel rAF, `dispose()` geometries/materials/textures, remove controls/listeners, `renderer.dispose()`, `renderer.forceContextLoss()` on leave.

### Budgets (per visible 3D slide)

| Metric | Budget |
|---|---|
| Triangles | ≤ 150k (hero), ≤ 60k (supporting) |
| Draw calls | ≤ 12 |
| Textures | ≤ 8; ≤ 2048²; total ≤ 40 MB GPU |
| Model download | ≤ 3 MB gzipped |
| DPR | ≤ 2; ≤ 1.5 on low-end |
| Frame time | ≤ 16.7 ms p95 at 1600×900 |
| Lights | 1 key + 1 fill + 1 rim; no shadow maps on low-end |
| Post-processing | none by default; bloom only for product hero with a measured budget |

### Fallbacks

- WebGL unavailable → static poster + annotated callouts.
- Low-end device (`deviceMemory ≤ 4`, `hardwareConcurrency ≤ 4`, `prefers-reduced-data`) → lower DPR, disable shadows/auto-rotate, or poster.
- Reduced motion → static camera, manual orbit only.
- Offline → model must be local, never a CDN URL.

---

## 1. Turntable

- **Job**: inspect a product/object from all sides.
- **Camera**: perspective 35–50° FOV, eye-level, distance 2.2–3× bounding radius.
- **Motion**: idle auto-rotate ≤ 6°/s; pause on any input; damping 0.92.
- **Lighting**: key 45° upper-left, fill opposite at 30%, rim behind for silhouette.
- **Controls**: drag orbit, wheel zoom, reset; clamp polar 15–165°.
- **Reveal**: model fades/scales in 400 ms, then optional slow rotation.
- **Failure**: auto-spin during narration; camera inside model; no reset.
- **Check**: silhouette reads at rest; no jitter; reset exact.

## 2. Exploded Assembly

- **Job**: show how parts compose the whole.
- **Data**: per-part explode vector + label anchor; precomputed in model space.
- **Motion**: 600 ms per state, `ease-in-out`, part stagger 20–40 ms; slider is direct.
- **Camera**: fixed three-quarter view; don't move while exploding.
- **Labels**: project part anchors to screen; clamp to viewport; leader lines.
- **Reveal**: assembled → explode → labels → reassemble.
- **Failure**: parts fly offscreen; labels detach; no part names; reset jumps.
- **Check**: every part has a name/function; assembled state exact.

## 3. Cutaway / Section

- **Job**: reveal internal structure without exploding.
- **Data**: clipping plane position/orientation; cap material.
- **Motion**: 400–600 ms plane sweep; optional section highlight.
- **Camera**: orthographic or long-lens perspective to reduce distortion.
- **Implementation**: Three.js clipping planes + stencil cap; or pre-modeled cut geometry for reliability.
- **Failure**: hollow shell exposes backfaces; section plane cuts labels; no indication of cut.
- **Check**: internal parts readable; cut direction labeled.

## 4. Camera Path

- **Job**: guided tour through a scene.
- **Data**: 3–5 keyframes (position, target, FOV); Catmull-Rom interpolation.
- **Motion**: 2–6 s per move, `ease-in-out`; pause on input; Esc stops.
- **Camera**: keep horizon level; avoid roll; maintain target framing.
- **Reveal**: play on presenter command only; show "next view" affordance.
- **Failure**: motion sickness from rapid direction changes; ending frame mismatched with next slide.
- **Check**: final frame equals the next slide's start; 60 fps.

## 5. Spatial Data

- **Job**: place data in 3D space (trajectories, fields, point clouds).
- **Data**: positions + scalar/vector attributes; color/size mapping.
- **Motion**: slow rotation or camera drift only if it aids depth; no constant spin.
- **Implementation**: `Points`/`InstancedMesh`; custom shader for > 100k points; LOD.
- **Interaction**: orbit, point hover/selection, filter by attribute.
- **Failure**: overplotting; no depth cues; color-only encoding; millions of points without LOD.
- **Check**: depth readable (parallax, fog, size attenuation); selection returns values.

## 6. Terrain

- **Job**: communicate topography/site context.
- **Data**: DEM heightfield + imagery/draped texture; vertical exaggeration explicit.
- **Motion**: slow fly-to; no exaggerated spin.
- **Implementation**: Three.js plane geometry displaced by heightmap; MapLibre terrain as alternative.
- **Interaction**: orbit, zoom, toggle exaggeration, inspect elevation.
- **Failure**: unlabeled vertical exaggeration; texture stretched; no scale bar.
- **Check**: scale bar + exaggeration label; north direction.

## 7. Point Cloud

- **Job**: show lidar/photogrammetry structure.
- **Data**: XYZ + intensity/color; downsampled for presentation.
- **Motion**: slow orbit; avoid dense fly-through.
- **Implementation**: `THREE.Points` with size attenuation; octree/LOD for large clouds; precompute bounding sphere.
- **Interaction**: orbit/zoom, clip box, color by height/intensity.
- **Failure**: uniform dense cloud with no structure; points too large (blobs); no scale.
- **Check**: structure visible at 1600×900; point count/frame stable.

## 8. Product Hero

- **Job**: make a product feel premium and tangible.
- **Data**: high-quality GLB; studio HDR or procedural lighting; contact shadow.
- **Motion**: subtle entry (400 ms), slow turntable optional; no gimmicks.
- **Implementation**: ACES tone mapping, soft key/fill/rim, ground reflection or shadow catcher.
- **Interaction**: orbit limited to ±30° so the hero angle is preserved; reset.
- **Failure**: over-bright bloom; floating object with no shadow; camera angle hides the product.
- **Check**: material reads correctly; edges clean; no aliasing at 1600×900.

## 9. Annotated Model

- **Job**: attach explanations to physical locations.
- **Data**: 3D anchors + label text; screen-space projection.
- **Motion**: labels fade in 200 ms; hide labels behind geometry optionally.
- **Implementation**: project anchor with `vector.project(camera)`; CSS overlay; depth test via raycast if needed.
- **Interaction**: click hotspot → detail card; list alternative; keyboard focus.
- **Failure**: labels drift on resize; overlap; hidden behind model with no indication.
- **Check**: labels stay attached through orbit/zoom; list matches hotspots.

## 10. Assembly Build

- **Job**: show construction from parts to whole.
- **Data**: part order + start/end transforms; assembly logic.
- **Motion**: 80–150 ms per part; total ≤ 2 s; connectors last.
- **Camera**: fixed; orbit disabled during build.
- **Interaction**: step/play/reset; scrub optional.
- **Failure**: random order; parts intersect; no completion state.
- **Check**: order is physically plausible; final state equals assembled model.

---

## Lighting & material defaults

- Renderer: `antialias: true`, `powerPreference: 'high-performance'`, `outputColorSpace = SRGBColorSpace`, `toneMapping = ACESFilmicToneMapping`, exposure 1.0–1.2.
- Key light: directional, intensity 2–3, upper-left 45°.
- Fill: hemisphere or directional, intensity 0.4–0.8, opposite side.
- Rim: directional from behind, intensity 1–2, no shadow.
- Ground: shadow catcher or subtle gradient; avoid pure black voids.
- Materials: PBR metalness/roughness; avoid pure white/gold; check sRGB textures.
- Background: match the deck surface; use fog/depth fade for spatial context.

## Loading & failure UX

- Poster image shown ≤ 200 ms after mount; progress bar if load > 800 ms.
- If WebGL context creation fails, show poster + "3D unavailable on this device" and keep content accessible.
- On context loss, attempt one restore; otherwise fallback.
- Never block slide navigation on model loading; the slide should be readable immediately.

## Cleanup checklist

- [ ] `cancelAnimationFrame` for the render loop.
- [ ] Remove `pointerdown/move/up`, `wheel`, `resize`, `visibilitychange` listeners.
- [ ] Dispose geometries, materials, textures, render targets.
- [ ] Dispose controls.
- [ ] `renderer.dispose()`; `forceContextLoss()` on slide leave.
- [ ] Clear any timers/intervals used for animation.
- [ ] Verify GPU memory does not grow after visiting all 3D slides twice.
