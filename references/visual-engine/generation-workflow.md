# Generation Workflow — STEP 1–9 (生成工作流)

Binding contract: `README.md`. Every claim requires browser output; `NOT_RUN` is never `PASS`. A step is complete only when its acceptance is met.

## 1. Pipeline

| Step | Inputs | Outputs | Acceptance | Owned by |
|---|---|---|---|---|
| 1 Content analysis | brief, sources, audience, constraints | mode, subject, through-line, density map, claim–evidence ledger, material inventory | every claim statused; mode on `<html data-artifact>` | `art-direction.md` STEP 1 |
| 2 Art direction | STEP 1 | 1–2 design languages, 5–7 tensions, Visual Style Profile, five pre-layout plans | anti-template PASS; counts in bounds | `art-direction.md` STEP 2 |
| 3 Color planning | Profile, materials | 2–3 background systems (tokens, layers, material, section map); 3–5 font-color systems; accent jobs | layers, material and scrim verified; counts exact | `background-systems.md`, `type-system.md` |
| 4 Type planning | Profile, CJK decision | 5–15 families, one primary role each; body face fixed | count and roles checkable in computed styles | `type-system.md` |
| 5 Asset planning | Profile, asset plan | search briefs → candidates → scores → manifest → unique slots | every item total ≥80, relevance ≥24; 0 duplicates | `asset-curation.md` |
| 6 Layout planning | card/grid plan, ledger | per-page card structure, ≥2 grids, ≥3 shapes, focal + secondary, floating block, density rhythm | plan complete before any HTML | `card-grammar.md` |
| 7 Implement | all plans | HTML/CSS/TS, `data-*` declarations, offline assets, responsive mode | builds and serves offline; console 0 | `SKILL.md` |
| 8 Visual review | built artifact | audit output, screenshots, ranked defect list | every gate measured, none inferred | `README.md` §6, `references/qa/` |
| 9 Iterate | defects | fixes or composition redesign; round-2 evidence | no passing gate regresses | this file §5–7 |

## 2. Pre-build checklist (before any HTML)

- [ ] `data-artifact` decided; phone-first briefs use `report`.
- [ ] Through-line, ledger, density map and material inventory exist; 0 unlabelled claims; synthetic data and design targets labelled.
- [ ] Style Profile frozen for verbatim copy into manifest `styleProfile`.
- [ ] 2–3 background systems with tokens; one hue thread/material family; sections and boundaries assigned.
- [ ] 5–15 type families with roles; body face fixed; Latin/CJK separate; fonts offline-safe.
- [ ] 3–5 font-color systems named (family + color + weight + tracking + surface).
- [ ] Card/grid plan: ≥2 grids, ≥3 shapes, focal + 2–4 secondary, one floating block per page, density rhythm.
- [ ] Asset slots and search briefs written; manifest started before the first `<img>`; licenses recorded.
- [ ] Anti-template test PASS on three random pages.
- [ ] `deck`: 1600×900 scaling plan; `report`: mobile reflow at 390 px.

## 3. Final quality gate (release)

Run after round 2 against the built artifact; source review cannot satisfy a gate. Each gate ends with a verdict from §6.

### 3.1 Composition gates (Artistic Composition Engine §10)

| ID | Gate | Verified by | Pass condition |
|---|---|---|---|
| C1 | Backgrounds 2–3 | distinct `data-bg-systems`; computed `background-image` per section | exactly 2–3 ids; each section ≥2 gradient layers or gradient+SVG filter; 70/22/8 field logic; scrim protects copy |
| C2 | Fonts 5–15 | computed first-family tokens | 5 ≤ distinct families ≤ 15 = `data-font-count`; one primary role per face; ≤1 adjacent role; no paragraph in mono, decorative or handwritten |
| C3 | Font-color systems 3–5 | distinct `data-type-system` ids | 3–5; each a named combination, not a per-paragraph color |
| C4 | Asymmetry | screenshots; focal bounding box | focal mass off the centre axis, or a span/overlap breaks it; centred pages only as declared ceremony |
| C5 | Card variance | measured card rects + attributes | 0 duplicate width×height pairs (±1 px, unless `data-card-repeat`); ≥2 `data-grid`; ≥3 `data-shape`; ≥1 span/overlap |
| C6 | Focal point | thumbnail scan of every page | one focal card + 2–4 secondary; focal identifiable in under 2 s; no five equal cards |
| C7 | Meaningful assets | manifest `usage.purpose` | every asset has a one-line content job; no asset stands in for a chart, table or argument |
| C8 | No uniform containers | `data-shape` + screenshots | containers follow content (mount, crop, rail, numeral field, floating); not all rounded rectangles; not one ratio per image |
| C9 | Content clarity | screenshots + claim map | one job per page; claim visible; reading path follows hierarchy; body contrast ≥4.5:1, large ≥3:1; 0 overflow/occlusion |
| C10 | No AI template smell | anti-template test | PASS; none of the banned defaults in `anti-template.md` or `art-direction.md` §2.5 |

### 3.2 Asset gates (Module 11 §11)

| ID | Gate | Verified by | Pass condition |
|---|---|---|---|
| A1 | Independent count | manifest items | 3–6 single page / 8–15 at 3–5 pages / 12–25 at 6–10 pages; never padded by repetition |
| A2 | Duplicates | `sha256` + `sourceUrl` + visual check | 0, except `approvedReuse` narrative pairs with a recorded reason |
| A3 | Source completeness | manifest field audit | 100% carry sourceUrl, originalName, author, credit, license, hash; no search-thumbnail URLs |
| A4 | Load success | browser network log | 0 failed; every `data-asset-id` resolves to a manifest item |
| A5 | Topic relevance | `score.relevance`, `score.total` | relevance ≥24 and total ≥80 for every asset; one rationale sentence recorded |
| A6 | Style consistency | Profile `rules` / `imageLanguage` audit | 0 assets violate the Profile |
| A7 | Resolution | intrinsic vs displayed size | ≥1.5× display for all; any below 1× fails |
| A8 | Meaningless images | `usage.role` / `usage.purpose` | 0 empty or generic purposes |
| A9 | Asset pile-up | screenshots vs claim map | images never outweigh data or argument; no page stuffed |
| A10 | Re-crop reuse | hash + visual comparison | one binary appears once; no flip/rotate/filter/resize disguise; same image not background and card subject unless `approvedReuse` |

### 3.3 Release line

Ship only when all C and A gates PASS and: console/page errors 0; failed requests 0; duplicates 0; irrelevant 0; unexplained 0; failed loads 0; unvetted 0; report mode has no horizontal overflow at 390 px. Any failure returns to its owning step; no silent lowering.

## 4. Mode gates (deck vs report)

- `deck`: 1600×900 logical canvas, one transform scale; evidence at 1600×900 and 1280×720; mobile is the whole canvas scaled; documented print/reflow exceptions allowed.
- `report`: scroll document, CSS Grid/Flexbox; desktop and mobile both first-class; at 390 px: 0 horizontal overflow, no clipped text; no mobile exceptions.
Both modes: offline build, 0 console errors, 0 failed requests.

## 5. Two-round review protocol

**Round 1 — baseline.** Build; run `node scripts/check-assets.mjs` (static) and `node scripts/audit-visual.mjs --url <url> --name <work>` (browser); screenshot every page and viewport; build a contact sheet; score every gate from evidence; write a defect list ranked blocker → major → minor; fix blockers and majors only.

**Round 2 — verification.** Rebuild; rerun every check; re-screenshot; compare with round 1; re-score changed gates with new evidence; confirm no regression; record final verdicts. Fewer than two rounds is not a pass.

Human gates — relevance, style consistency, focal hierarchy, reading path, anti-template judgment — are signed from screenshots; scripts can fail a work but cannot pass one alone.

## 6. Verdict policy

| Verdict | Meaning | May be issued when |
|---|---|---|
| `PASS` | Verified at the stated scope, evidence recorded | every hard gate passes; nothing is NOT_RUN |
| `CONDITIONAL_PASS` | Works with named limitations | all blockers pass; limitations named and non-core |
| `FAIL` | Reproducible defect | any hard gate fails; a high score cannot override |
| `INSUFFICIENT_EVIDENCE` | Evidence does not cover the claim | evidence exists but is partial or ambiguous |
| `NOT_RUN` | Not executed | never reported as pass |

Verdict files cite evidence; keep screenshots, audit JSON and logs.

## 7. Redesign composition vs recolor

Recolor is valid only for palette, contrast or legibility defects. Redesign the composition (return to STEP 6) when any two triggers hold:

- the contact sheet shows the same skeleton (focal position/count, card grid) on 3+ consecutive pages;
- a recolored version still fails the anti-template test;
- rotating the background changes hue but the structure is identical;
- type roles changed but hierarchy is still 32/24/16;
- assets were swapped but occupy the same slots, and every card is still a rounded rectangle in one bento grid.

One recolor attempt per failure. If it does not clear the trigger, the defect is structural, not chromatic.
