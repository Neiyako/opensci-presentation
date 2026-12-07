# Asset Curation and Anti-Repetition (素材策展与反重复)

Module 11 implementation. Contract: `references/visual-engine/README.md` §5–6; the contract wins on conflict. Style Profile: `art-direction.md`; card shapes: `card-grammar.md`; delivery gates: `generation-workflow.md`.

## 1. Core principle

Every image passes all six gates at once; one failure removes it: relevance (claimed subject), style consistency (§5), color harmony (palette hues or a declared accent), scene plausibility (time/place/context), decorative purpose (job + slot), quality (§7 at display size). No image beats a wrong image (宁缺毋滥).

## 2. Anti-repetition (BLOCKER)

One binary, one use: no second use, no re-crop/flip/rotate/filter/size variant, no background-plus-card reuse without approval, no CSS `background-image` of a used file, no cross-section repeat without narrative approval. Dedupe by `sourceUrl` (aliased URLs count as duplicates), `sha256` of the vendored binary (equal hash = duplicate even renamed), and visual inspection (mirroring defeats hashes, not eyes). Exception: one named narrative pair (cover plate, later detail enlargement) in `approvedReuse: {narrative, locations}`.

## 3. Asset Manifest

Report `<work>/assets.manifest.json`; deck `assets/manifest.json`. Shipped assets only; rejects in §12. `data-asset-id` = item `id` on every `<img>` and CSS-background element. README §5; ten fields.

| Field | Rule |
|---|---|
| `id`, `file` | slug = `data-asset-id`, never reused; local path, byte-identical to `hash`, no URLs |
| `sourceUrl`, `originalName` | original page, not thumbnail/CDN; source filename |
| `topic`, `style`, `dominantColor` | subject; style; sampled hex |
| `width`, `height`, `license` | intrinsic px; approved string (§10) |
| `author`, `credit` | attribution |
| `hash` | `sha256:<64 hex>`; recomputed |
| `score` | ≥80, relevance ≥24; sub-scores + `total` |
| `usage` | `{location, purpose, role, status}`; one location |
| `alt` | meaningful; `""` decorative only |
| `approvedReuse` | optional narrative pair (§2) |

`usage.location` = `section-<nn>#<slot>`; `role` from §6; `status` = planned → vendored → placed → verified. "Visual interest" fails check 8.

Example:

```json
{
  "version": "1.0.0", "work": "monet-garden-report",
  "styleProfile": {
    "primaryStyle": "impressionist-editorial", "secondaryStyle": "herbarium-field-notes",
    "palette": ["#274a3f", "#e8dfc9", "#c98a2e"],
    "material": "cold-press paper fiber + soft oil grain", "light": "diffuse garden daylight",
    "imageLanguage": "oil-painting details, botanical plates, pond-surface crops",
    "composition": "asymmetric editorial register, generous margins",
    "rules": ["no stock people", "no 3D renders", "no filters on evidence images"] },
  "items": [{
    "id": "monet-waterlily-detail", "file": "assets/monet-waterlily-detail.webp",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Detail_of_%22The_Water-Lily_Pond%22_by_Claude_Monet_02.jpg",
    "originalName": "Detail of \"The Water-Lily Pond\" by Claude Monet 02.jpg",
    "topic": "impressionist painting — water-lily pond", "style": "impressionist oil painting",
    "dominantColor": "#5b6f52", "width": 900, "height": 600, "license": "Public domain",
    "author": "Kritzolina (photo of the Monet painting)",
    "credit": "Claude Monet, The Water-Lily Pond (detail), PD, Wikimedia Commons.",
    "hash": "sha256:edd160e4753ff2c8ef65c9c774f06c61870f3883575ca6f6c311d3b61f31d2a2",
    "score": { "relevance": 27, "style": 24, "color": 17, "composition": 13, "quality": 9, "total": 90 },
    "usage": { "location": "section-02#chapter-plate", "purpose": "chapter atmosphere; no data", "role": "hero-visual", "status": "verified" },
    "alt": "Impressionist water-lily detail: green and lilac brushstrokes" }]
}
```

## 4. Topic relevance review

Answer first: subject, discipline, content, audience, style (§5), palette/light, asset job/role (§6).

Formula: core subject + specific object + style/medium + visual trait; filter by source (`site:commons.wikimedia.org ...`).

Good: `atmospheric cloud formation aerial photo` · `satellite hurricane imagery` · `cumulonimbus anvil aerial photo` · `Monet water lilies painting` · `impressionist garden oil painting` · `impressionist oil paint texture` · `bridge cable anchor detail photo` · `steel truss engineering drawing`.

Bad unless a real job: `beautiful background` · `abstract art` · `aesthetic image` · `colorful wallpaper` · `modern illustration` · `futuristic technology background` — no subject, style or job.

## 5. Visual Style Profile

Write before searching; it is `styleProfile` and feeds art direction. Fields: `primaryStyle`/`secondaryStyle`; `palette` (3–5 hex; assets match or declare an accent); `material` (paper fiber, cyanotype, halftone); `light` (raking, diffuse, noir); `imageLanguage` (archival plates, specimen crops, map fragments); `composition`; `rules` (forbidden registers).

Pass/fail per field. Impressionist rejects cyberpunk portraits, 3D robots, handshake stock, cartoon icons, unrelated buildings, foreign flat art. Science-editorial rejects fashion ads, game assets, unrelated art; allows real science photography, experiments, remote sensing, data viz, technical illustration.

## 6. Quantity and diversity

Guidance, not quota: 1 page 3–6; 3–5 pages 8–15; 6–10 pages 12–25. Never repeat to reach a count; below the band is fine with a job per asset; above needs a reason.

Roles: `hero-visual` 主视觉装饰 · `corner-ornament` 角落艺术装饰 · `card-illustration` 卡片内部插图 · `texture` 局部纹理 · `evidence` 科学或主题相关图像 · `transition` 页面过渡装饰. ≥8 assets → ≥3 roles; three consecutive items of one role is a defect. `usage.purpose` names content + job, not vibe.

## 7. Image quality gate

| Check | Pass / fail |
|---|---|
| Resolution | intrinsic ≥1.5× layout box; <1× or upscale fails |
| Watermark | none at 100% or display size |
| Crop | subject intact; axes, scale bars, error bars kept |
| Compression | no banding/blocking/mosquito noise |
| Wrong content | subject confirmed at full size |
| Color | `dominantColor` recorded; clashes need an accent rationale |
| AI artifacts | none (fingers, text, geometry); never evidence |
| Composition | one focal point; type space; both viewports survive |
| Display size | sourced for slot; thumbnail hero fails |

Fail: blurred hero; low-res upscale; watermark; beheaded crop; broken URL; unchecked result; hotlink.

## 8. Search-and-verify workflow

1. Need — §4 brief; no search first.
2. Search — §4 formula, 3–6 variants.
3. Collect — ≥3 per slot from the file page; page URL, not thumbnail/CDN.
4. Review — 100%: subject, style, crop, watermark, artifacts.
5. Score — 30/25/20/15/10; ≥80 total; relevance <24 rejects.
6. Dedupe — hash; compare candidates and manifest; inspect near-duplicates.
7. Assign — container, `usage.location`, `data-asset-id`.
8. Verify — `node scripts/audit-visual.mjs --url <url> --name <work>`; loads, ids, ratios; screenshot.

```bash
mkdir -p assets/candidates
curl -L --fail --output assets/candidates/monet-waterlily.webp "<direct-file-url-from-the-source-page>"
shasum -a 256 assets/candidates/monet-waterlily.webp        # Linux: sha256sum
sips -g pixelWidth -g pixelHeight -g format assets/candidates/monet-waterlily.webp
ls -l assets/candidates/monet-waterlily.webp                # file size
shasum -a 256 assets/*.webp | awk '{print $1}' | sort | uniq -d   # duplicate hashes
```

ImageMagick: `identify -format '%w %h %m\n' <file>`. Copy, never hotlink; rename to the id; optimize; re-hash after re-encode.

## 9. Design constraints

Never a substitute for a chart, table, argument or data. Jobs: painting as ornament; science photo as card auxiliary; landscape as edge atmosphere; architecture as anchor; texture as supplement; illustration as explanation. Forbidden: one image per card; gap-filling; decoration above data; one rounded rectangle/ratio for all.

Containers (card `data-shape`): free crop (`square`, focal point), circle window (`circle-window`), irregular mask (`arch`/`cut-corner`/`torn edge`), overflow (`data-overlap`), floating (`data-floating`), edge collage. ≥3 assets → ≥2 shapes; all one fails.

## 10. Sources and licenses

Sources: Wikimedia Commons (per-file license), Unsplash, Pexels, NASA (PD; logo excluded), NOAA, museum open access (Smithsonian, Met, Rijksmuseum, Wellcome). Record page, name, author, license, credit; attribution in `assets/ATTRIBUTION.md`.

CC BY: creator, title, source, license, changes. CC BY-SA adds share-alike; avoid NC/ND for client work. Never claim commercial rights for unclear licenses; unclear/editorial/rights-managed items do not ship. Watermarked previews and thumbnails are never sources; AI images record tool/model/date, never evidence.

## 11. Automated audit

`node scripts/check-assets.mjs` (static) and `node scripts/audit-visual.mjs --url <url> --name <work>` (browser; `check` = check-assets, `audit` = audit-visual). Checks 1–10 = Module 11 §11; 11–12 = README §5–6; relevance/style/meaning stay human.

1. Independent count — audit — ids vs `items.length`; equal; band optional.
2. Duplicates — both — hash/`sourceUrl` groups; 0 (except `approvedReuse`).
3. Source completeness — check — provenance fields; 0 missing.
4. Load success — audit — `<img>` complete, `naturalWidth > 0`; 100%.
5. Topic relevance — check + human — ≥24 relevance, ≥80 total, rationale.
6. Style consistency — check + human — `style` ∈ `imageLanguage`; profile complete.
7. Resolution — audit — intrinsic ≥1.5× layout box; <1× fails.
8. Meaningless — check + human — purpose names content + job; alt present.
9. Pile-up — audit + human — count vs §6 band; no 3-role run.
10. Re-crop reuse — audit + human — one hash, many crops; 0.
11. License validity — check — approved set; 0 unclear.
12. Slot uniqueness — both — one location per item; 0 orphans/unlisted.

Acceptance: 0 duplicates (approved pairs listed), irrelevant, unexplained uses, failed loads, unvetted, re-crop variants, invalid licenses, orphans. Failure → STEP 3/4. PASS needs scripts + screenshots; NOT_RUN ≠ PASS.

## 12. Build-note ledger and anti-patterns

Ledger in build notes; rejects here; manifest holds shipped items only.

```markdown
| Slot | Asset id | Score | Status | Reason |
|---|---|---|---|---|
| section-02#chapter-plate | monet-waterlily-detail | 90 | accepted | texture + green match |
| section-04#card-2 | unsplash-handshake | 61 | rejected | stock people; relevance 17 < 24 |
```

Anti-patterns: image in every card; stock handshakes/robots/holograms; background+card reuse; re-crops as new plates; one rounded rectangle for all; thumbnails as sources; hotlinks; low-res heroes; axis-cropping filters; AI as evidence; manifest from memory; count-chasing.
