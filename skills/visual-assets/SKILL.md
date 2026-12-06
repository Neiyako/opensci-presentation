---
name: visual-assets
description: Sources, vets, licenses, optimizes, and vendors images, icons, illustrations, textures, and 3D assets for presentation use, including attribution and offline packaging. Use when a deck needs visual material beyond type and vector graphics. Triggers: "配图", "素材", "图片版权", "图标", "三维素材", "image licensing", "find a photo", "asset manifest", "offline assets". Not for generating data charts (use scientific-visualization) or deciding the overall visual style (use art-direction).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Visual Assets

## Role

Supply visual material with evidence: where it came from, who made it, what license permits, whether the resolution is sufficient, and whether it will still load offline on presentation day. Assets are content, not decoration. Every asset must earn its place by carrying information, atmosphere, or identity that type alone cannot.

## When to invoke

- The narrative calls for photography, scientific imagery, illustration, texture, icons, or 3D models.
- A deck currently relies on generic stock imagery or icon piles.
- Assets must be packaged for offline or on-site delivery.
- License or attribution status is unclear.

## Inputs

- Art-direction image language and forbidden clichés.
- Content claims that the image must support.
- Output resolutions and target file-size budget.
- Offline requirement and redistribution policy.

## Workflow

1. Write an asset brief per slide: what the image must show, what it must not imply, crop behavior, and whether it is evidence, atmosphere, or explanation. Reject assets that only fill space.
2. Search reputable sources: Unsplash and Pexels for atmosphere (check the license terms at download time), Wikimedia Commons for documentary and scientific images, NASA Image Library for public-domain space and Earth imagery, Smithsonian Open Access and Poly Haven for 3D, Google Fonts and Fontsource for type. Record the exact source URL and retrieval date.
3. Verify license and attribution requirements before download. Prefer public domain, CC0, and clearly licensed sources. Treat "free" as a claim to verify, not a license. Never use unlicensed commercial imagery, celebrity likenesses, or logos without permission.
4. Check technical fitness: full-bleed images should be at least 2400 px wide for a 1600x900 canvas; inline images at least 2x their display size; charts and diagrams should be vector (SVG) whenever possible; 3D models should fit a stated triangle and file-size budget.
5. Record every asset in `assets/manifest.json` or the slide's frontmatter: id, path, source URL, author, license, license URL, retrieval date, dimensions, file size, checksum, intended slide, alt text, and attribution text.
6. Normalize and optimize: convert photography to AVIF/WebP with a JPEG fallback, strip metadata unless required, resize to the largest needed display size, and never upscale. Keep originals outside the build if licensing allows archival.
7. Vendor assets locally under `assets/` and reference relative paths. Do not hotlink. Provide a fallback color or generated placeholder for every remote asset so a failed request does not break the layout.
8. Apply a consistent treatment only if the art direction calls for it: duotone, grain, crop ratio, border, caption style. Treatment must not distort scientific evidence or misrepresent the subject.
9. Write attribution and source lines. Full attribution belongs on a credits slide or notes; short source labels belong on scientific images. Keep the on-slide credit legible at presentation distance.
10. Re-run the asset audit after any replacement: path exists, license recorded, dimensions sufficient, alt text present, checksum matches.

## Decision rules

- Evidence images: preserve aspect ratio and content; no generative fill, no misleading crop, no heavy filters.
- Atmosphere images: treatment is allowed, but must not imply a false factual claim.
- Icons: use one icon family, 1.5-2 px stroke at 24 px, and only when the icon improves scanning. Never use an icon as the only label.
- Illustration: prefer a coherent custom or single-library style over mixed styles.
- 3D: total model payload <= 8 MB per slide and <= 20 MB per deck unless a documented exception; use Draco or Meshopt compression.
- Full-bleed photography: one dominant subject, enough quiet area for type, and a planned text-protection gradient or mask.
- If no suitable asset exists, generate a vector or canvas visual rather than shipping a generic stock photo.

## Quality bar

- 100% of assets have source, author, license, and retrieval date recorded.
- Zero hotlinked assets in the presentation build.
- No image below 2x its displayed pixel dimensions.
- Every image has meaningful alt text or an explicit decorative marker.
- Offline build loads all critical assets with the network disabled.
- Attribution is present and readable wherever the license requires it.
- No asset introduces a factual claim the source material does not support.

## Anti-patterns

- Generic "business people shaking hands" or "robot hand touching screen" stock imagery.
- A different icon style on every slide.
- Low-resolution images stretched to full bleed.
- Unlabeled images that imply experimental evidence.
- Hotlinking Wikimedia or Unsplash URLs in the final deck.
- Using a 3D model without checking its license or polygon budget.
- Decorative asset piles that compete with the actual content.
- Cropping a scientific figure to remove axes, scale bars, or error bars.

## Reference loading

- `assets/manifest.json` for the live asset ledger.
- `references/design-principles/` for image-text hierarchy and cropping.
- `references/visual-styles/` for style-specific image treatment.
- `docs/asset-sources.md` for approved sources and license notes.

## Hand-off

Return to `presentation-director`: asset list with licenses, manifest path, optimization results, attribution text, and offline verification. Pass image crops and focal points to `layout-engine`; pass chart and diagram assets to `scientific-visualization` and `diagram-engineering`.
