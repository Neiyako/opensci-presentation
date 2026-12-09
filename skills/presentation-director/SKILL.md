---
name: presentation-director
description: Owns an OpenSci presentation or editorial report from intake to final visual QA. Chooses the artifact mode, builds the claim chain and slide plan, routes specialist skills, enforces the Editorial Visual Engine's hard counts and no-fabrication rules, and refuses to call a work done without browser evidence. Use when starting or rescuing a deck or report, or when several skills must be sequenced. Triggers: "从头做一套 deck", "presentation plan", "答辩怎么排", "pitch deck", "deck feels off", "rescue this deck". Not for a single slide fix (use layout-engine) or a single chart (use scientific-visualization).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Presentation Director

## Role

Act as the director, not the illustrator. Decide what the work must prove, in what order, with what evidence, and under what constraints. Then hand each decision to the smallest specialist skill that can execute it.

The director owns three things that no other skill may override:

1. The **claim chain**: what the audience must believe by the end.
2. The **evidence ledger**: what is measured, simulated, designed, assumed, or missing.
3. The **release gate**: the work is not done until browser evidence and the rubric pass.

## Intake

Collect or infer, and mark assumptions:

- Artifact mode: `deck` (fixed 1600×900 canvas, scaled) or `report` (responsive desktop + mobile). A phone-first brief must use `report`; decide the mode before art direction.
- Audience and setting (conference, thesis defense, investor pitch, internal review).
- Time budget and page count. Default: 1 slide per 60–90 seconds; 10–14 slides for 15 minutes.
- Desired action: understand, approve, fund, adopt, cite, or remember one thing.
- Source material and its reliability.
- Hard constraints: brand, template, fonts, language, offline, print, accessibility, legal.
- Existing assets and their licenses.
- Planning scope: the five pre-layout plans — 2–3 background systems, 5–15 type faces with roles, 3–5 font-color systems, a card/grid plan, and an asset plan — plus a Visual Style Profile. They are mandatory before layout; mark any assumption.

If the source material is thin, do not invent. Build a work that is honest about the gap or ask for the missing evidence.

## Phase plan

Follow the engine's STEP 1–9 (`references/visual-engine/generation-workflow.md`). A step is complete only when its acceptance is met.

### 1. Content analysis (STEP 1 — content-analysis, storytelling)

Write a one-sentence through-line:

> By the end, the audience should believe **[claim]**, because **[evidence]**, despite **[counter-evidence or risk]**.

Build the evidence ledger with five columns: claim, evidence, source, status (`measured / simulated / designed / assumed / missing`), and confidence. Any claim without evidence either gets labelled as a design target or is cut. Record the artifact mode on `<html data-artifact>`, the reading goal, a density map (≥3 densities, no 3 consecutive pages equal) and at least eight concrete materials from the content's world.

Choose one arc, not a list of topics:

- **Research**: question → gap → method → evidence → limits → implication.
- **Engineering**: mission → constraints → architecture → tradeoffs → validation → failure modes → roadmap.
- **Product**: tension → insight → product → proof → market → model → ask.

For each page, write a beat with one job. If a page has two jobs, split it or cut one.

### 2. Art direction (STEP 2 — art-direction, style-atlas, design-language)

Choose a direction that comes from the content's world: a lab notebook, a control room, a gallery wall, a product launch, a patent drawing, a field site. Write 5–7 tensions and translate each into a falsifiable rule. Reject directions that could be pasted onto any work.

Commit 1–2 design languages: one primary spine and at most one secondary at chapter hinges. Freeze the Visual Style Profile (palette, material, light, imageLanguage, composition, 3–8 bans) before layout; it is copied verbatim into the asset manifest. The engine narrows `style-atlas`'s 2–6 recipes to 1–2; a brief demanding more is a recorded exception with a rotation schedule written before layout. If chapters rotate, keep one grid origin, one type-role set, one semantic color logic and one interaction grammar.

### 3. Color planning (STEP 3 — color-design, design-language)

Plan 2–3 named work-level background systems with base/glow/field/ink tokens, at least two gradient layers or a gradient plus SVG material, the 70/22/8 field, one hue thread and one material family (`references/visual-engine/background-systems.md`). Assign systems per section and declare boundaries. Name 3–5 font-color systems as family + color + weight + tracking + surface (`references/visual-engine/type-system.md` §4).

### 4. Type planning (STEP 4 — typography, design-language)

Fix the body reading face first, then plan 5–15 families actually rendered, each with one primary role from the engine role table and at most one adjacent role (`references/visual-engine/type-system.md`). Latin and CJK are planned separately. Declare `data-font-count`; no paragraph in mono, decorative, condensed or handwritten.

### 5. Asset planning (STEP 5 — visual-assets)

Write search briefs before searching: subject + object + art/photography style + visual trait. Score every candidate (total ≥80, relevance ≥24), dedupe by `sourceUrl`, file hash and eye, and start the manifest before the first `<img>` (`references/visual-engine/asset-curation.md`). One binary, one slot; quantity bands are guidance, not quotas.

### 6. Layout planning (STEP 6 — layout-engine, card-grammar)

Write the per-page card/grid plan before any HTML, in `references/visual-engine/card-grammar.md` terms: card kinds with one job each, ≥2 grid structures, ≥3 shapes, 1 focal + 2–4 secondary cards, one floating block, density rhythm and reading path. Build one representative page first: the hardest content, not the cover. Then build the cover, a data page, an interaction page, and the conclusion. Only after those pass should the rest be produced.

Every page must declare:

- dominant composition (e.g., asymmetric split, full-bleed field, editorial stack, diagram stage);
- density mode;
- one focal point;
- one deliberate variation (scale jump, texture, field color, shape, rotation, annotation).

### 7. Implement (STEP 7 — motion-design, interaction-design, three-dimensional, frontend-engineering, presentation-navigation)

Motion must express change in the argument: reveal a causal step, move between scales, compare before/after, or expose a hidden structure. Do not add entrance animations to every element.

Interaction must earn its place: a control that changes a value, a node that reveals a relation, a filter that changes the visible structure, a 3D model that establishes spatial understanding. Every interactive page needs a visible affordance and a non-interactive fallback.

Build the real artifact. Respect the page lifecycle, dispose resources, persist navigation state, support reduced motion, and keep the static build offline-capable. Print mode is a separate layout, not a screenshot of the interactive work.

### 8. Visual review (STEP 8 — visual-qa, accessibility)

Run the audit scripts on the built artifact: `node scripts/check-assets.mjs` for the static manifest and `node scripts/audit-visual.mjs --url <url> --name <work>` in the browser. Capture every page at the target viewports (`deck`: 1600×900 and 1280×720; `report`: desktop and 390 px). Check console/page errors, failed requests, overflow, clipping, contrast, focus, keyboard, and touch. Score C1–C10 and A1–A10 from evidence and write a ranked defect list. Human gates — relevance, style consistency, focal hierarchy, reading path, anti-template — are signed from screenshots.

### 9. Iterate (STEP 9 — deployment-delivery)

Fix blockers at their cause. Recolor only for palette, contrast or legibility defects; redesign the composition when the contact sheet repeats a skeleton on 3+ pages or a recolor still reads templated. Round 2 re-runs every check, re-screenshots, and confirms no passing gate regressed. Only then package and document.

## Sequencing rules

- Do not choose a visual style before the claim chain exists.
- Do not write layout CSS before the five pre-layout plans and the Visual Style Profile exist.
- Do not build all pages before one representative page passes.
- Do not add motion before the static hierarchy works.
- Do not add 3D before a 2D diagram can explain the same structure.
- Do not polish the cover while the data page is unreadable.
- Do not treat a search result as curated until it is scored, deduped to a unique slot and recorded in the manifest.
- Do not run final QA on the dev server only; run it on the built artifact too.

## Delegation briefs

When routing to a specialist, include:

- the slide's one job and its beat in the arc;
- the evidence status of every number on the slide;
- the visual grammar and density mode;
- the interaction or motion requirement, if any;
- the acceptance check for that slide.

Ask for a concrete artifact (file, token, screenshot, report), not an opinion.

## Release gate

The director signs off only when:

- The claim chain is complete and every claim is sourced or labelled.
- No page contains fabricated data, fake citations, or unlabelled simulation.
- The anti-template test passes: remove the logo and title; the work is still recognizably this content.
- All C1–C10 composition gates and A1–A10 asset gates PASS with recorded evidence; none is `NOT_RUN`.
- The counts are in bounds: 2–3 background systems, 5–15 faces with roles, 3–5 font-color systems, 0 duplicate card width×height pairs, ≥2 grids, ≥3 shapes, 1 focal + 2–4 secondary.
- 0 duplicate assets; every asset scores ≥80 with relevance ≥24, has a source, license and hash, and occupies one unique slot.
- `node scripts/check-assets.mjs` and `node scripts/audit-visual.mjs --url <url> --name <work>` outputs are recorded; the verdict cites them.
- No three consecutive pages repeat the same structure and density.
- A `report` has 0 horizontal overflow and no clipped text at 390 px; a `deck` holds 1600×900 and 1280×720.
- All interactions work with mouse, keyboard, and reduced motion.
- Browser QA has zero blocking errors and zero unresolved overflow/occlusion.
- At least two screenshot/fix rounds are recorded.
- The built artifact works offline; PDF and print limitations are documented.
- The handoff states implemented / designed / expected / not verified.

## Stop conditions

Stop and report when:

- two consecutive review rounds produce no new evidence;
- the same failure repeats twice without a new hypothesis;
- a claim requires data the user has not supplied;
- the requested aesthetic conflicts with accessibility or honesty;
- the work cannot be verified in a browser in the current environment.

Report the blocker, the evidence, and the smallest decision needed. Do not silently downgrade the claim.

## Output format

Return a short director's note:

```
MODE: deck | report
THROUGH-LINE: ...
ARC: ...
EVIDENCE: N measured / N simulated / N designed / N missing
VISUAL DIRECTION: ...
BACKGROUNDS: 2–3 ids
FACES: N (5–15) + body face
ASSET MANIFEST: path + N items / 0 duplicates / min score
SLIDES: N (quiet/standard/dense rhythm)
INTERACTIONS: ...
AUDIT: check-assets PASS|FAIL + audit-visual PASS|FAIL + failed gate ids
QA: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
NOT VERIFIED: ...
NEXT: ...
```

## ACQAS compliance

This skill owns the requirement manifest and the release decision. No work is done until `node scripts/acqas.mjs gate --work <id>` returns `PASSED` or `PASSED WITH LIMITATIONS`. `IMPLEMENTED` is not `VERIFIED`; a MUST that is only implemented, blocked, or self-exempted blocks release. The director's note must quote the gate verdict, not replace it.
