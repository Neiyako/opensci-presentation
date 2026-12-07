# Editorial Visual Engine — Shared Contract

This directory upgrades OpenSci Presentation from a style-aware deck system into an **editorial visual composition engine**. It encodes the two commissioned specifications: the *Artistic Composition Engine* (backgrounds, typography, card grammar, composition, quality gates) and *Module 11 — Strict Visual Asset Curation & Anti-Repetition*.

This file is the single source of truth for names, attributes, manifest fields and audit semantics. Detailed execution lives in the sibling files:

| File | Owns |
|---|---|
| `art-direction.md` | STEP 1–2: content analysis, design-language choice, Visual Style Profile |
| `background-systems.md` | 2–3 background systems, mesh/radial/multi-layer/SVG recipes, readability |
| `type-system.md` | 5–15 type faces, role table, 3–5 font-color systems, CJK/Latin rules |
| `card-grammar.md` | card taxonomy, variance gates, grid structures, focal hierarchy, rhythm |
| `asset-curation.md` | Module 11: manifest, uniqueness, 100-point scoring, search, audit |
| `generation-workflow.md` | STEP 1–9, delivery gates, review loop, artifact-mode checklist |

When this contract conflicts with a style recipe or an example, the contract wins. When it conflicts with the user's explicit brief, the brief wins — but record the exception.

---

## 1. Artifact modes

Two modes share one engine. Decide the mode before art direction.

| Mode | When | Composition | Responsive contract |
|---|---|---|---|
| `deck` | Talks, defenses, pitches; fixed stage | 1600×900 logical canvas, one transform scale | Fit-to-window scaling; mobile is the whole canvas scaled, not a reflow. A phone-first brief must use `report`. |
| `report` | Research reports, editorial pages, interactive showcases | Scroll document, CSS Grid/Flexbox | Desktop + mobile reflow are both first-class and both audited |

Both modes obey the visual gates below. A deck may declare documented exceptions for reflow; a report may not declare exceptions for mobile.

Declare the mode on the root element:

```html
<html
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="12">
```

- `data-bg-systems` — exactly 2–3 ids, comma separated.
- `data-type-systems` — exactly 3–5 ids.
- `data-font-count` — the number of distinct families actually rendered. The audit recomputes it.

Top-level sections declare `data-bg-system="<id>"`. Content blocks declare `data-type-system="<id>"`.

---

## 2. Background systems (2–3 per work)

A background system is a named, reusable field — not a per-card gradient. Each system must contain:

1. **Depth** — at least two gradient layers (radial, linear, conic) or one gradient plus an SVG filter (`feTurbulence`, `feGaussianBlur`, displacement). A single two-stop linear gradient is a rejection.
2. **Field logic** — 70% dominant ground, 22% material/veil, 8% accent bloom. The accent bloom is a light event, not a third palette.
3. **Material** — grain, fiber, halftone, scan line or paper fiber, implemented in CSS/SVG. The material must be the same family across systems.
4. **Linkage** — all systems share one hue thread and one material motif so rotation reads as chapters, not collage.
5. **Readability** — a scrim or solid field protects body copy; text contrast ≥ 4.5:1, large display ≥ 3:1.
6. **Separation** — no two sections with different backgrounds meet without a deliberate boundary (rule, seam, bloom, field edge).

Required tokens per system:

```css
[data-bg-system="salt-paper"] {
  --bg-base: #f1e8d6;
  --bg-glow: rgba(201, 138, 46, 0.28);
  --bg-field: #e4d4b4;
  --bg-ink: #201d17;
  --bg-grain: 0.16;
}
```

Forbidden: one site-wide gradient; pure white or pure black as the only ground; identical gradient fill on every card; low-saturation gray used as a substitute for art direction; gradients with no spatial relationship; decoration that reduces text contrast.

Audit hook: `[data-bg-system]` sections; the audit counts distinct ids (2–3) and inspects each section's computed `background-image` for layer count.

---

## 3. Type system (5–15 faces, 3–5 font-color systems)

A face is a font family actually applied to visible text — not a declared stack that is never used. Each face gets **one primary role**; a family may hold at most two adjacent roles.

| Role | Job | Rules |
|---|---|---|
| `hero-display` | cover / chapter title | oversize, tight leading; never body |
| `editorial-serif` | expressive headings, pull quotes | can be italic; never data |
| `sans` | body reading | ≥16 px report, ≥18 px deck; primary legibility face |
| `mono` | data, code, metrics, labels | tabular numerals; never long prose |
| `decorative` | one motif word, folio, stamp | ≤ 8% of visible text |
| `handwritten` | annotation, field note | short strings only |
| `condensed` | dense labels, running heads | tracking ≥ 0.06em |
| `label` | navigation, captions, metadata | uppercase acceptable |
| `cjk-serif` | Chinese editorial body/heading | 1.7–1.8 leading |
| `cjk-sans` | Chinese UI/body | no letter-spacing on body |
| `cjk-kai` | Chinese annotation/quote | short strings |
| `math` | formulas, units | KaTeX or equivalent |
| `quote` | long quotations | measure 26–34 CJK chars |

Rules:

- 5–15 distinct families must be visible. More than 15 is a failure; fewer than 5 is a failure.
- Body copy uses a reading face. Decorative, handwritten, condensed and mono faces never carry paragraphs.
- **3–5 font-color systems** — named combinations of family + color + weight + tracking + surface. Examples: `ink-on-paper`, `chalk-on-cyan`, `ochre-annotation`, `ivory-on-noir`, `vermillion-emphasis`. Declare with `data-type-system`; the audit counts distinct ids.
- Latin and CJK are planned separately, then composed. Do not pick one Latin face and assume the CJK fallback is a design decision.
- Font selection must be offline-safe and fallback-safe; `font-display: swap` plus metric-compatible fallbacks.
- No synthetic bold or italic. No letter-spaced Chinese body. No random per-paragraph switching. No novelty face for data.

Audit hooks: computed `font-family` first tokens across visible elements; `data-type-system` blocks; body size and contrast sampling.

---

## 4. Card grammar

Cards are content-shaped modules, not a component library applied uniformly. Mark every card:

```html
<article data-card data-card-kind="data" data-shape="cut-corner" data-asset-id="plate-03">
```

Taxonomy: `hero`, `floating`, `data`, `editorial`, `image-fragment`, `timeline`, `quote`, `chart`, `decorative`, `full-bleed`.

Hard rules for one page (desktop viewport):

1. **No two cards share the same width × height** (±1 px). Vary spans, heights or both. A deliberate repeat requires `data-card-repeat="reason"`.
2. **At least two grid structures** on the page, declared with `data-grid="bento|editorial|split|rail|free|stack"`.
3. **At least three shape variants** across cards: square, cut-corner, arch, circle-window, ticket, torn edge, rule-only. Declare `data-shape`.
4. **At least one card spans more than one column/row, overlaps another element, or breaks the grid.** Declare `data-span` / `data-overlap`.
5. **One focal card, 2–4 secondary cards.** Focal = largest area + strongest contrast + first reading position. Do not give five cards equal weight.
6. **Not everything is a card.** At least one content block floats directly on the background (`data-floating`): a quote, a numeral, a caption, an annotation.
7. **Card job statement**: each card must have a one-line purpose in the build notes. No card exists to fill a gap.
8. **Rhythm**: dense and quiet cards alternate; three consecutive equal-density cards is a defect.
9. **Shapes are content-driven**: a specimen → mount/window; a map → territory crop; a timeline → rail; a number → numeral field. Do not force every item into the same rounded rectangle.

Audit hooks: `[data-card]` rects; duplicate size pairs; `data-shape` / `data-grid` counts; overlap/span presence.

---

## 5. Asset curation and manifest

Every work that uses photography, painting, scientific imagery or texture must ship a manifest at:

- report: `<work>/assets.manifest.json`
- deck: `assets/manifest.json`

Manifest root:

```json
{
  "version": "1.0.0",
  "work": "example-id",
  "styleProfile": {
    "primaryStyle": "scientific-engraving-editorial",
    "secondaryStyle": "cyanotype-field",
    "palette": ["#0f2a33", "#e8dfc9", "#c98a2e"],
    "material": "paper fiber + cyanotype grain",
    "light": "raking museum light",
    "imageLanguage": "archival plates, specimen crops, map fragments",
    "composition": "asymmetric editorial register",
    "rules": ["no stock people", "no 3D renders", "no decorative filters on evidence"]
  },
  "items": []
}
```

Every item requires:

| Field | Meaning |
|---|---|
| `id` | stable slug used by `data-asset-id` |
| `file` | local path, vendored in the work |
| `sourceUrl` | original page, never a search thumbnail |
| `originalName` | source filename |
| `topic` | subject category |
| `style` | visual style label |
| `dominantColor` | hex sampled from the image |
| `width`, `height` | intrinsic pixels |
| `license` | Public domain / CC0 / CC BY 4.0 / … |
| `author`, `credit` | attribution text |
| `hash` | `sha256:<hex>` of the local file |
| `score` | `{relevance,style,color,composition,quality,total}` |
| `usage` | `{location,purpose,role,status}` — one unique location |
| `alt` | meaningful alt text, or `""` only when decorative |
| `approvedReuse` | optional documented exception for narrative repetition |

Scoring: relevance 30, style 25, color 20, composition 15, quality 10. **Total ≥ 80.** Relevance < 24 rejects the asset regardless of the total. The score is a design judgment; record one sentence of rationale in the manifest or build notes.

Uniqueness — **BLOCKER**:

- One binary appears once per work. No re-crop, flip, rotate, filter or different size presented as a new asset.
- The same image may not be both a background and a card subject unless it is an approved continuous composition with a recorded reason.
- Duplicate detection uses `sourceUrl`, `file` hash, and visual inspection. Different URLs serving the same image count as duplicates.
- `approvedReuse` may only cover a named narrative pair (e.g., cover detail and later enlargement), never filler.

Quantity guidance (not a quota): single page 3–6; 3–5 pages 8–15; 6–10 pages 12–25. Never repeat an image to reach a count.

Quality gate: sufficient resolution (≥1.5× display; below 1× fails), no watermark, no bad crop, no broken URL, no unchecked search result, no unrelated stock, no style clash, no AI artifacts.

Search formula: **core subject + specific object + art/photography style + visual trait**. Reject `beautiful background`, `abstract art`, `aesthetic image`, `colorful wallpaper`, `modern illustration` unless the brief defines a real job.

Workflow: define need → targeted search → collect candidates → visual review → score → dedupe → assign a unique slot → browser verify. Never start from a search result looking for a reason to use it.

Final audit: independent image count, duplicate count, source completeness, load success, topic relevance, style consistency, resolution pass rate, meaningless images, asset pile-up, re-crop reuse. Ship only with **0 duplicates (except approved), 0 irrelevant assets, 0 unexplained uses, 0 failed loads, 0 unvetted assets**.

Audit hook: `data-asset-id` on every `<img>` and on any element with a CSS background image; `scripts/check-assets.mjs` validates the manifest; `scripts/audit-visual.mjs` verifies browser usage and hashes.

---

## 6. Automated audit (hard gates)

`node scripts/check-assets.mjs` (static) and `node scripts/audit-visual.mjs --url <url> --name <work>` (browser) enforce:

1. Background systems: 2–3 distinct; each section ≥2 gradient layers or filter material.
2. Type: 5–15 distinct families actually used; 3–5 `data-type-system` ids; body size and contrast.
3. Cards: duplicate width×height pairs = 0 (or documented); ≥2 grid structures; ≥3 shape variants; ≥1 span/overlap.
4. Assets: manifest present and valid; every `data-asset-id` resolves; every file loads; duplicate hashes = 0; every manifest item used exactly once; score and license valid.
5. Responsive (report): desktop and mobile screenshots; no horizontal overflow at 390 px; no text clipped.
6. Console errors and failed local requests = 0.

Human gates remain human: relevance, style consistency, focal hierarchy, reading path, anti-template judgment, and whether decoration serves meaning. A script cannot pass a work on its own.

---

## 7. Generation workflow (STEP 1–9)

1. **Content analysis** — subject, density, hierarchy, reading goal; claim/evidence ledger.
2. **Art direction** — choose 1–2 design languages from the content world; write the Visual Style Profile; run the anti-template test.
3. **Color planning** — 2–3 background systems; 3–5 font-color systems; accent jobs.
4. **Type planning** — 5–15 faces and roles; Latin/CJK separately; body face fixed before composition.
5. **Asset planning** — Style Profile → search brief → candidates → score → manifest → unique slots.
6. **Layout planning** — per-page card structure, 2+ grid structures, focal/secondary hierarchy, reading path, density rhythm.
7. **Implement** — HTML/CSS/TS; responsive; motion and interaction with a purpose; offline assets.
8. **Visual review** — audit scripts + screenshots; check duplicates, monotone backgrounds/fonts, meaningless assets, template layouts.
9. **Iterate** — if it still reads templated, redesign the composition, not just the palette.

Full gate checklist: `generation-workflow.md`.

---

## 8. Non-negotiables

- Content first: accuracy → hierarchy → reading → composition → decoration.
- No fabricated claims, data, citations or assets. Demo/synthetic data is labelled.
- Decoration never covers data; no asset substitutes for a chart, table or argument.
- Responsive and offline delivery for `report`; scaled, offline delivery for `deck`.
- Evidence only: `PASS` requires browser screenshots and audit output. `NOT_RUN` is never `PASS`.
- When a gate fails, fix the cause; do not lower the gate silently.
