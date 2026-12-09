---
name: visual-assets
description: Curates, scores, licenses, vendors, and audits visual assets under Module 11 of the Editorial Visual Engine, with a strict manifest, uniqueness blocker, 100-point scoring, search briefs, image quality gate, and offline delivery. Use when a deck or report needs photography, scientific imagery, illustration, texture, icons, or 3D. Triggers: "配图", "素材", "图片版权", "图标", "三维素材", "image licensing", "find a photo", "asset manifest", "offline assets". Not for generating data charts (use scientific-visualization) or deciding the overall visual style (use art-direction).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Visual Assets

## Role

Supply visual material with evidence: where it came from, who made it, what license permits, whether resolution is sufficient, and whether it still loads offline on presentation day. Assets are content, not decoration, and one binary is used once per work.

`references/visual-engine/asset-curation.md` is the binding Module 11 contract; `references/visual-engine/README.md` §5–6 defines the manifest fields and hard gates, and `references/visual-engine/generation-workflow.md` holds gates A1–A10. When they conflict with this skill, the contract wins.

## When to invoke

- The narrative calls for photography, scientific imagery, illustration, texture, icons, or 3D models.
- A work relies on generic stock imagery or icon piles.
- Assets must be packaged for offline or on-site delivery.
- License, attribution, duplication, or resolution status is unclear.

## Inputs

- Artifact mode: `deck` (fixed canvas) or `report` (responsive desktop + mobile).
- The frozen Visual Style Profile: palette, material, light, image language, composition, bans.
- Content claims each asset must support, plus the slot and display size.
- Offline requirement and redistribution policy.

## Manifest contract

- Report works: `assets.manifest.json` at the work root.
- Deck works: `assets/manifest.json`.
- The manifest holds shipped items only; rejected candidates stay in the build-note ledger.
- Every `<img>` and every element with a CSS background image declares `data-asset-id` equal to an item `id`.
- Each item is referenced exactly once; a second reference needs `approvedReuse` naming the pair.

## Manifest fields

Every shipped item carries all required fields. The JSON Schema is `references/visual-engine/asset-manifest.schema.json`.

| Field | Rule |
|---|---|
| `id` | Stable slug, equal to `data-asset-id`; never reused. |
| `file` | Local path vendored in the work; byte-identical to `hash`; never a URL. |
| `sourceUrl` | Original file page, never a search thumbnail or CDN link. |
| `originalName` | Source filename. |
| `topic` | Subject category. |
| `style` | Visual style label; must match the Profile. |
| `dominantColor` | Hex sampled from the image. |
| `width`, `height` | Intrinsic pixels. |
| `license` | An exact allowed string (see Sources and licenses). |
| `author`, `credit` | Attribution text. |
| `hash` | `sha256:<64 lowercase hex>` of the local file; recomputed. |
| `score` | `{relevance, style, color, composition, quality, total}`; total = component sum. |
| `usage` | `{location, purpose, role, status}`; one unique location; status `planned → vendored → placed → verified`. |
| `alt` | Meaningful alt text; `""` only for decorative, texture, background, or ornament roles. |
| `approvedReuse` | Optional `{reason, with: [ids]}` for one named narrative pair; never filler. |

## Scoring (100 points)

| Component | Max | Judges |
|---|---|---|
| relevance | 30 | the claimed subject and content job |
| style | 25 | fit with the Visual Style Profile |
| color | 20 | palette harmony or a declared accent |
| composition | 15 | focal point, crop, type-safe space |
| quality | 10 | resolution, artifacts, watermark, compression |

Pass conditions: **total ≥80**, **relevance ≥24**, total equals the sum of components. Relevance below 24 rejects the asset regardless of total. Record one sentence of scoring rationale in the manifest or build notes; "looks good" is not a rationale.

## Uniqueness — BLOCKER

One binary appears once per work.

- No second use, and no re-crop, flip, rotate, filter, or different size presented as a new asset.
- The same image may not be both a background and a card subject unless it is one approved continuous composition with a recorded reason.
- Dedupe by `sourceUrl`, by `sha256` of the vendored file (equal hash = duplicate even after renaming), and by visual inspection (mirroring defeats hashes, not eyes).
- Different URLs serving the same image count as duplicates. A CSS `background-image` of a used file counts as a reuse.
- `approvedReuse` may cover one named narrative pair only, such as a cover plate and its later detail enlargement; it can never cover filler or a count target.

A duplicate fails the release gate. No visual or scheduling reason overrides this.

## Visual Style Profile

Write the Profile before searching; it is copied verbatim into `styleProfile` and feeds art direction.

| Field | Content |
|---|---|
| `primaryStyle`, `secondaryStyle` | Named visual languages. |
| `palette` | 3–5 hex colors; assets match or declare an accent. |
| `material` | Paper fiber, cyanotype, halftone, grain. |
| `light` | Raking, diffuse, noir, museum. |
| `imageLanguage` | Archival plates, specimen crops, map fragments. |
| `composition` | Asymmetric register, centered plate, edge atmosphere. |
| `rules` | Forbidden registers and subjects. |

Judge each candidate pass/fail against the Profile. An impressionist-editorial Profile rejects cyberpunk portraits, 3D robots, handshake stock, cartoon icons, and unrelated buildings; a science-editorial Profile rejects fashion ads, game assets, and unrelated art, but allows real science photography, experiments, remote sensing, data visualization, and technical illustration.

## Search formula

**Core subject + specific object + art/photography style + visual trait.**

Filter by source when useful (`site:commons.wikimedia.org …`) and write 3–6 query variants per slot. Start from a written need, never from a search result looking for a reason to use it.

- Good: `atmospheric cloud formation aerial photo`, `satellite hurricane imagery`, `Monet water lilies painting`, `bridge cable anchor detail photo`, `steel truss engineering drawing`.
- Reject unless the brief defines a real job: `beautiful background`, `abstract art`, `aesthetic image`, `colorful wallpaper`, `modern illustration`, `futuristic technology background`.

## Quantity and roles

Guidance, not a quota: 3–6 assets for a single page; 8–15 for 3–5 pages; 12–25 for 6–10 pages. Never repeat an image to reach a count; below the band is fine when every asset has a job, above it needs a reason.

Roles: `hero-visual`, `corner-ornament`, `card-illustration`, `texture`, `evidence`, `transition`. With ≥8 assets use ≥3 roles; three consecutive items of one role is a defect. `usage.purpose` names the content and the job, not the vibe.

## Image quality gate

| Check | Pass / fail |
|---|---|
| Resolution | intrinsic ≥1.5× the layout box; below 1× fails; no upscale. |
| Watermark | none at 100% or display size. |
| Crop | subject intact; axes, scale bars, and error bars kept. |
| Compression | no banding, blocking, or mosquito noise. |
| Wrong content | subject confirmed at full size. |
| Color | `dominantColor` recorded; a clash needs an accent rationale. |
| AI artifacts | none (fingers, text, geometry); AI imagery is never evidence. |
| Composition | one focal point; type-safe space; both viewports survive. |
| Display size | sourced for the slot; a thumbnail hero fails. |

Fail: blurred hero, low-res upscale, watermark, beheaded crop, broken URL, unchecked search result, hotlink.

## Workflow (8 steps)

1. **Need** — write the slot brief: content, job, crop behavior, display size, viewport, and whether the asset is evidence, atmosphere, or explanation.
2. **Search** — apply the formula, 3–6 variants, filtered by source.
3. **Collect** — at least 3 candidates per slot, taken from the file page; record `sourceUrl` and `originalName`.
4. **Review** — inspect 100% at full size: subject, style, crop, watermark, artifacts.
5. **Score** — 30/25/20/15/10; total ≥80, relevance ≥24; write the rationale.
6. **Dedupe** — compare hashes, URLs, and near-duplicates against the candidate pool and the manifest.
7. **Assign** — choose the container shape, `usage.location` (`section-<nn>#<slot>`), `data-asset-id`; copy the file into the work and re-hash after any re-encode.
8. **Verify** — run both audit scripts, screenshot the rendered slot, set `usage.status` to `verified`.

## Sources and licenses

Sources: Wikimedia Commons (per-file license), Unsplash, Pexels, NASA (public domain; logo excluded), NOAA, and museum open access such as Smithsonian, Met, Rijksmuseum, and Wellcome. Record page, filename, author, license, and credit; keep attribution in `assets/ATTRIBUTION.md`.

Allowed `license` strings, exactly: `Public domain`, `CC0`, `CC0 1.0`, `CC BY 1.0`, `CC BY 2.0`, `CC BY 2.5`, `CC BY 3.0`, `CC BY 4.0`, `CC BY-SA 1.0`, `CC BY-SA 2.0`, `CC BY-SA 2.5`, `CC BY-SA 3.0`, `CC BY-SA 4.0`, `NASA`, `NOAA`.

- CC BY requires creator, title, source, license, and a note on changes. CC BY-SA adds share-alike; avoid NC/ND for client work.
- Never claim commercial rights for an unclear license. Unclear, editorial, or rights-managed items do not ship.
- Watermarked previews and thumbnails are never sources. Copy and vendor the file; never hotlink.
- AI images record tool, model, and date; they are never evidence.

## Final audit

Ship only with **0 duplicates (approved narrative pairs listed), 0 irrelevant assets, 0 unexplained uses, 0 failed loads, 0 unvetted assets**.

Static validation:

```bash
node scripts/check-assets.mjs --work examples/editorial
node scripts/check-assets.mjs --all
```

`check-assets.mjs` validates the manifest root and Style Profile, every required field, vendored file presence, `sha256` hashes, id/sourceUrl/hash uniqueness, score totals and relevance, allowed licenses, unique `usage.location`, `approvedReuse` integrity, and exactly-once `data-asset-id` references. `--fix-hashes` rewrites hashes only after the drift cause is understood.

Browser audit:

```bash
node scripts/audit-visual.mjs --url http://127.0.0.1:5173/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
```

`audit-visual.mjs` verifies that images load, every rendered asset has an id, no URL or hash is duplicated, and intrinsic resolution covers the displayed box; it writes `audit.json` plus desktop and mobile screenshots under `qa/visual/<name>/`. Exit 1 is a release blocker even when the images look fine.

Relevance, style consistency, and whether an image means anything remain human gates: read the manifest purposes, then look at the screenshots. `NOT_RUN` is never `PASS`.

## Decision rules

- Evidence images: preserve aspect ratio and content; no generative fill, misleading crop, or heavy filter.
- Atmosphere images: treatment is allowed, but must not imply a false factual claim.
- Icons: one family, 1.5–2 px stroke at 24 px, and only when the icon improves scanning; never an icon as the only label.
- Illustration: one coherent custom or single-library style, not mixed styles.
- 3D: total payload ≤8 MB per page and ≤20 MB per work unless documented; use Draco or Meshopt compression.
- Full-bleed photography: one dominant subject, quiet area for type, and a planned text-protection scrim or mask. At 1600×900 the intrinsic width needs ≥2400 px.
- If no suitable asset exists, build a vector or canvas visual; never ship generic stock as a fallback.
- An asset never substitutes for a chart, table, argument, or data.

## Quality bar

- 100% of assets have sourceUrl, originalName, author, credit, license, and hash recorded.
- 0 duplicate binaries; 0 hotlinks; 0 assets below 1× display resolution.
- Every asset scores ≥80 total and ≥24 relevance; every total equals its component sum.
- Every image has meaningful alt text or an explicit decorative role.
- The offline build loads all critical assets with the network disabled.
- Attribution is present and readable wherever the license requires it.
- No asset introduces a factual claim the source does not support.
- `check-assets.mjs` and `audit-visual.mjs` both pass on the built artifact.

## Anti-patterns

- Image in every card; an asset pile competing with the content.
- Generic handshake, robot, or hologram stock.
- One binary used as background and card subject; re-crops sold as new plates.
- One rounded rectangle and one ratio for every image.
- Search thumbnails as sources; hotlinked Wikimedia or Unsplash URLs.
- Low-resolution heroes stretched to full bleed.
- Cropping a scientific figure to remove axes, scale bars, or error bars.
- AI imagery presented as evidence; manifest written from memory.
- Repeating an image to reach a quantity band.

## Reference loading

- `references/visual-engine/asset-curation.md` — Module 11 detail: uniqueness, quality gate, search, ledger, anti-patterns.
- `references/visual-engine/README.md` §5–6 — manifest fields and hard gates.
- `references/visual-engine/asset-manifest.schema.json` — machine-readable manifest contract.
- `references/visual-engine/generation-workflow.md` — A1–A10 gates and the two-round review; load before signing off a manifest.
- `references/visual-engine/art-direction.md` — Visual Style Profile inputs.
- `references/visual-assets/sources-and-licenses.md` — source and attribution guidance.
- The live `assets.manifest.json` or `assets/manifest.json` — current ledger.

## Hand-off

Return to `presentation-director`: manifest path, asset count and roles, scores, rejected ledger, attribution path, and audit results. Pass crops and focal points to `layout-engine`; pass chart and diagram assets to `scientific-visualization` and `diagram-engineering`; hand the final audit evidence to `visual-qa`.

## ACQAS compliance

The manifest is the evidence. `scripts/check-assets.mjs` must PASS with the item count recorded; a duplicate binary, a missing license, a score below 80, or relevance below 24 is a blocker. A visual asset that is not in the manifest, or a manifest entry never rendered, cannot be counted as delivered. Hand-picked images without a search brief and scores are a forbidden shortcut, not curation.
