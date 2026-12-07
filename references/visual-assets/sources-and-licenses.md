# Visual Assets: Sources, Licenses, and Attribution

Assets are the most common source of legal and visual debt in presentations. Record provenance before an asset enters the deck.

## 1. Source shortlist

| Need | Source | License posture (verify per item) |
|---|---|---|
| Photography | Unsplash | Unsplash License (free commercial use; attribution appreciated; restrictions on resale/competing services) |
| Photography | Pexels | Pexels License (free use; similar restrictions; check model/property releases) |
| Historical/scientific images | Wikimedia Commons | Per-file license: CC0, CC BY, CC BY-SA, public domain; check attribution and share-alike |
| Space/earth science | NASA Image and Video Library | Generally public domain; NASA logo/insignia and some third-party items restricted |
| 3D environments/props | Poly Haven | CC0 |
| Museum/open collections | Smithsonian Open Access | CC0 for marked items; check metadata |
| Icons | Lucide | ISC |
| Icons | Tabler Icons | MIT |
| Icons | Phosphor Icons | MIT |
| Fonts | Fontsource | Package license follows each font (OFL, Apache-2.0, etc.) |
| Fonts | Google Fonts | Mostly OFL/Apache-2.0; per-family metadata |
| Maps | OpenStreetMap / MapLibre providers | OSM data ODbL (attribution required); tile provider terms apply |
| Scientific figures | Original papers/repositories | Usually copyrighted; request permission or recreate from data with citation |

Do not invent a license. If an item's license is unclear, do not ship it.

## 2. License families and traps

- **CC0 / public domain**: no attribution required, but keep provenance for integrity. Public domain status varies by jurisdiction.
- **CC BY**: attribution required; specify creator, title, source, license, and changes.
- **CC BY-SA**: attribution + share-alike; embedding in a deck is usually fine, but derivative image edits may inherit SA. Avoid for brand assets.
- **CC BY-NC / ND**: non-commercial or no-derivatives; risky for commercial talks, client work, or modified crops. Avoid by default.
- **Unsplash/Pexels licenses**: free to use, but do not sell unaltered copies, do not compile to replicate the service, and do not imply endorsement. People/brands may still require releases for commercial contexts.
- **Editorial-use-only**: not for marketing decks; often applies to news/agency images.
- **Rights-managed / Getty / Shutterstock**: never use without a license; watermarked previews are not usable.
- **Fonts**: OFL allows embedding; some licenses restrict web embedding or require renaming modified versions. Keep the license file.
- **Icons**: MIT/ISC require copyright notice in distributions; include `ATTRIBUTION.md`.
- **3D models**: Sketchfab items vary (CC BY, CC BY-SA, CC BY-NC, editorial). Check the model page, author, and whether a model release exists for people/brands.
- **Map tiles**: OSM attribution ("© OpenStreetMap contributors") is mandatory; commercial tile providers have usage caps.
- **AI-generated images**: document the tool/model/date; do not present as photographs of real events; check the provider's commercial terms.

## 3. Attribution template

Keep `assets/ATTRIBUTION.md`:

```markdown
## <asset filename>
- Title:
- Creator:
- Source URL:
- License: CC BY 4.0 (link)
- Retrieved: YYYY-MM-DD
- Changes: cropped, color-graded, composited
- Used in: examples/scientific slide 4
```

For CC BY in the deck, a compact credit line is acceptable if the full record exists in the repo: `Photo: Jane Doe / CC BY 4.0`.

## 4. Resolution and quality checks

- Full-bleed 1600×900: source ≥ 1920×1080; ideally 2560×1440 for 4K/projector zoom.
- Half-slide image: ≥ 1200 px on the long edge.
- Thumbnails/icons: SVG preferred; raster ≥ 1.5× display size (2× recommended for retina).
- Check compression artifacts at 100% and on a projector; avoid heavy JPEG artifacts in gradients.
- Check the focal point: the subject must survive a 16:9 crop and a 4:3 fallback.
- Avoid duplicate images across a deck unless intentional (motif).
- Do not upscale; re-source or reframe.
- Color: verify the image does not clash with the deck palette; grade consistently (same warmth/contrast) if used as a set.

## 5. Offline vendoring

- Download every asset into `assets/` with a stable filename; never hotlink at presentation time.
- Convert to AVIF/WebP + fallback; keep originals in `assets/originals/` (gitignored if large).
- For fonts: self-host WOFF2 and CSS; subset CJK to used glyphs if size matters.
- For models: local GLB, compressed; record the source and license.
- For maps: either bundle a static vector/GeoJSON or accept that tiles require network; for offline decks use a simplified schematic map.
- Run `scripts/check-assets.mjs` to detect remote URLs, missing files, and missing attribution.

## 6. Asset selection criteria

1. Information value: does it show something the text cannot?
2. Authenticity: is it the actual subject, or clearly labeled illustrative?
3. Resolution and crop compatibility.
4. License compatibility with public release and commercial talks.
5. Visual consistency with the art direction (light, color, texture).
6. No stereotypes, identifiable people without consent, or sensitive content.
7. No watermarks, logos, or branded products unless intentional.

## 7. Red flags

- A remote URL in the final build.
- An image with no recorded source.
- A "CC0" claim without the source page.
- A model or photo of a person used in a commercial deck without a release.
- An AI-generated image presented as experimental evidence.
- A map without attribution.
- An icon set used without its license file.
- A low-resolution image stretched full-bleed.
- A stock photo used to represent a specific real system ("our robot") when it is not.
