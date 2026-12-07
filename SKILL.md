---
name: opensci-presentation
description: Builds art-directed, interactive, offline-capable presentation decks and editorial reports as real frontend artifacts (HTML/CSS/TS), not slide templates. Drives every work through the Editorial Visual Engine: artifact mode, background systems, type roles, card grammar, and strict asset curation. Use for scientific talks, engineering defenses, product pitches, research reports, and editorial pages that must look designed rather than generated. Triggers: "做一套演示", "幻灯片", "答辩 PPT", "product pitch", "conference talk", "presentation design", "make a deck", "视觉叙事", "交互式演示". Not for editing an existing .pptx (use the pptx skill) or for a single static chart (use scientific-visualization).
license: MIT
metadata:
  version: "1.1.0"
  part-of: opensci-presentation
  entrypoint: skills/presentation-director/SKILL.md
---

# OpenSci Presentation

## What this is

An AI-native presentation system. It treats a deck as a designed frontend artifact: content structure, art direction, layout, motion, interaction, 3D/data visualization, accessibility, and browser QA are one pipeline. The output is a working deck, not a plan, not a mockup, and not a prettier PPT template.

The system is intentionally opinionated against template aesthetics: title + three rounded cards, purple-blue gradients, glassmorphism everywhere, identical fade-ins, decorative icons, and empty "modern" whitespace. Every deck must earn its visual language from its content.

## Start here

1. Read `skills/presentation-director/SKILL.md`. It owns intake, sequencing, and the final quality gate.
2. Classify the request:
   - **Scientific research** → Scientific Journal / Data Editorial / Scientific Illustration.
   - **Engineering defense** → Technical Blueprint / Engineering Documentation / Cinematic Technology.
   - **Product or startup pitch** → Premium Product Editorial / Editorial Magazine / Spatial Computing.
   - **Unclear** → run `content-analysis` first; do not choose a style before the argument is known.
3. Route to the smallest set of skills that can finish the job. Do not load all references.
4. If the user names a style, asks for a style library, or wants different looks across chapters, route to `style-atlas` after the narrative is known. Use it to pick a spine and write a rotation schedule before building; the engine narrows the work to 1–2 design languages, and no slide fuses more than two plus one accent motif.

## Editorial Visual Engine

The engine in `references/visual-engine/` supersedes any conflicting rule in older references or examples. Read `references/visual-engine/README.md` first: it owns the names, attributes, manifest fields and audit semantics. Execution detail lives in the sibling files.

Hard counts per work:

- 2–3 background systems, each with depth, material and a scrim that protects copy.
- 5–15 type families actually rendered, each with one primary role; the body face is fixed before composition.
- 3–5 font-color systems (family + color + weight + tracking + surface).
- Card variance: 0 duplicate width×height pairs, ≥2 grid structures, ≥3 shapes, 1 focal + 2–4 secondary cards.
- Assets: a manifest, one use per binary, score ≥80 with relevance ≥24, 0 duplicates.
- `report` mode: desktop and mobile both first-class, 0 horizontal overflow at 390 px. `deck` mode: 1600×900 logical canvas, scaled.

Generation follows STEP 1–9 in `references/visual-engine/generation-workflow.md`. Release requires the C1–C10 composition gates and A1–A10 asset gates. Audits: `node scripts/check-assets.mjs` (static manifest check) and `node scripts/audit-visual.mjs --url <url> --name <work>` (browser audit).

## Routing table

| Need | Skill |
| --- | --- |
| Intake, plan, sequencing, final gate | `presentation-director` |
| Extract claims, evidence, uncertainty from source material | `content-analysis` |
| Turn material into a narrative arc and slide beats | `storytelling` |
| Choose a defensible visual direction | `art-direction` |
| Select, fuse and rotate named styles across chapters | `style-atlas` |
| Turn direction into tokens and a visual grammar | `design-language` |
| Compose a single slide with hierarchy and rhythm | `layout-engine` |
| Typography, CJK typesetting, font pairing | `typography` |
| Color systems, contrast, semantic palettes | `color-design` |
| Motion, transitions, choreography | `motion-design` |
| Interaction models, state, discoverability | `interaction-design` |
| Charts, diagrams, scientific integrity | `scientific-visualization` |
| Infographics and explanatory graphics | `infographic-design` |
| 3D scenes, spatial diagrams, WebGL | `three-dimensional` |
| Runtime architecture, offline, performance | `frontend-engineering` |
| Navigation, presenter mode, print/PDF | `presentation-navigation` |
| Browser visual QA and the 100-point rubric | `visual-qa` |
| Asset sourcing, licensing, attribution | `visual-assets` |
| Accessibility and inclusive delivery | `accessibility` |
| Build, hosting, offline package, release | `deployment-delivery` |

## Non-negotiable rules

1. **No fabricated content.** Every number, quote, citation, customer, result, and market claim must come from supplied material or be explicitly labelled as a synthetic/demo estimate. Never present a demo number as a measured result.
2. **Distinguish states.** Report what is implemented, what is designed, and what is expected. A design target is not a result. A simulation is not a field test.
3. **Real artifact.** The deliverable must run in a browser. No placeholder pages, lorem ipsum, fake screenshots, dead buttons, or "TODO" in the final work.
4. **Content-driven form.** Choose layout, color, type, motion, and interaction from the argument. A style that could be swapped onto any deck is a template and must be rejected.
5. **Variety with discipline.** Every work carries 2–3 background systems, 5–15 typefaces with one primary role each, and 3–5 font-color systems; cards follow the variance gates (0 duplicate width×height pairs, ≥2 grid structures, ≥3 shapes, 1 focal + 2–4 secondary). Keep one grid origin, one semantic color logic, and one interaction grammar. A work may carry 1–2 design languages; a single slide may fuse at most two plus one accent motif. More requires a recorded exception and a rotation schedule written before layout. Variety is not randomness.
6. **Evidence, not vibes.** Visual quality claims require browser screenshots at the target resolution and recorded audit output from `scripts/check-assets.mjs` and `scripts/audit-visual.mjs`. `NOT_RUN` is not `PASS`. A script can fail a work but cannot pass one alone: relevance, style consistency, focal hierarchy and reading path are signed from screenshots.
7. **Offline and honest export.** The work must run from a static build without a network. PDF export must be described honestly: print layout, fonts, animations, and interactive states have limits.
8. **License and asset hygiene.** Record the source and license of every external asset. Ship `<work>/assets.manifest.json` (report) or `assets/manifest.json` (deck) with unique ids, hashes, scores and one use per binary. Score every asset (relevance 30 / style 25 / color 20 / composition 15 / quality 10), total ≥80 and relevance ≥24; a duplicate binary is a blocker. Do not ship commercial copyrighted material without permission.
9. **Generation gates.** Follow STEP 1–9 in `references/visual-engine/generation-workflow.md` and do not ship until the C1–C10 composition gates and A1–A10 asset gates pass. A failed gate is fixed at its cause; it is never lowered silently.
10. **Responsive delivery.** `report` must reflow and be audited on desktop and mobile: 0 horizontal overflow at 390 px, no clipped text. `deck` keeps the 1600×900 logical canvas and scales; a phone-first brief uses `report`.

## Working contract

### Artifact modes

Decide the mode before art direction; both share one engine. Declare it on `<html data-artifact="deck|report">`.

- **`deck`** — talks, defenses, pitches, fixed stage. A 1600×900 logical canvas with one transform scale, fit to the window. Mobile shows the whole canvas scaled, not a reflow. Evidence at 1600×900 and 1280×720.
- **`report`** — research reports, editorial pages, interactive showcases. A scroll document with CSS Grid/Flexbox; desktop and mobile reflow are both first-class and both audited at 390 px. A phone-first brief must use `report`.

A deck may declare documented print/reflow exceptions; a report may not declare mobile exceptions.

- Stack: Vite + TypeScript strict + vanilla DOM/CSS; ECharts for charts; Three.js for 3D; KaTeX for math. No framework required.
- Runtime: one mount/enter/leave/dispose lifecycle per slide or report section; abort listeners on leave; dispose charts, Three.js resources, observers, and RAF loops.
- Navigation: keyboard, wheel, touch, hash, overview, speaker notes, presenter window, fullscreen, print mode.
- QA: Playwright at the mode's viewports (`deck` 1600×900 and 1280×720; `report` desktop and 390 px), reduced motion, console/page errors, failed requests, overflow and clipping checks, interaction checks, and visual contact sheets.
- Accessibility: visible focus, semantic buttons, `aria-pressed` for toggles, reduced-motion path, contrast targets.

## Output contract

A finished delivery includes:

1. Working artifact entry (`index.html` + `main.ts` + slide/page modules + CSS).
2. `design-system/` tokens and shared components used by the work; when styles rotate, `references/style-atlas/style-atlas.css` provides the `data-style` override layer.
3. `<work>/assets.manifest.json` (report) or `assets/manifest.json` (deck) with the Visual Style Profile, scored and credited items, `sha256` hashes and one unique slot per asset; attribution in `assets/ATTRIBUTION.md`.
4. `qa/visual/<work>/audit.json`, screenshots, a contact sheet, and a report that lists console errors, failed requests, overflow findings, interaction results, gate verdicts, and the rubric score.
5. Build notes: artifact mode, the five pre-layout plans (backgrounds, type roles, font-color systems, card/grid, assets), one job line per card, the asset ledger, and the two-round review record.
6. Speaker notes for every slide or report section, including timing and what not to claim.
7. A short handoff note: what is implemented, what is designed-only, what is expected, and what was not verified; the rotation schedule and fusion statement when design languages rotate.
8. Documentation in English and Chinese when the work is part of a public release.

## Evidence standard

Use only these verdicts for quality claims:

- `PASS` — verified with evidence at the stated scope.
- `CONDITIONAL_PASS` — works, with named limitations.
- `FAIL` — reproducible defect.
- `INSUFFICIENT_EVIDENCE` — evidence exists but does not cover the claim.
- `NOT_RUN` — no execution; never report as pass.

A visual QA pass requires at least two screenshot/fix rounds and a final contact-sheet review. A code-only check cannot establish visual quality.

## Reference map

Load only what the current slide or decision needs:

- `references/visual-engine/` — the Editorial Visual Engine contract: artifact modes, background systems, 5–15 type roles, card grammar, asset curation, STEP 1–9 and the C1–C10/A1–A10 gates. Read `README.md` first; it supersedes conflicting older rules.
- `references/design-principles/` — anti-template tests, hierarchy, composition rhythm, narrative structure.
- `references/visual-styles/` — 15 deep style families with rules, not mood boards.
- `references/style-atlas/` — 30 compact style recipes (70/22/8 palettes, English prompt words, type voices, material, motion, fusion pairs), a rotation playbook, generated CSS, a visual preview and 30 openly licensed (PD/CC) reference images.
- `references/layout-patterns/` — 30 layouts and composition rules.
- `references/typography/` — pairings, CJK rules, scale.
- `references/color-palettes/` — 20 palettes with semantic roles.
- `references/motion-patterns/` — 25 patterns and choreography.
- `references/interaction-patterns/` — 25 patterns and state rules.
- `references/visualization/` — chart selection, scientific integrity, tool choice.
- `references/diagram-engineering/` — 10+ diagram families and engineering rules.
- `references/3d/` — 3D patterns, performance, fallback.
- `references/frontend-engineering/` — runtime, offline, accessibility.
- `references/qa/` — checklist and 100-point rubric.
- `references/visual-assets/` — sources, licenses, attribution.

## Definition of done

A work is done only when all of the following are true:

- The argument is legible without the speaker.
- The visual direction is specific to this content and survives the anti-template test.
- All C1–C10 composition gates and A1–A10 asset gates PASS with recorded audit output; nothing is `NOT_RUN` at release.
- 0 duplicate assets (except a documented `approvedReuse` narrative pair); every asset scores ≥80 with relevance ≥24 and occupies one unique slot.
- A `report` has no horizontal overflow and no clipped text at 390 px; a `deck` scales cleanly at 1600×900 and 1280×720.
- Every page or slide has a deliberate dominant composition; no three consecutive pages share the same density and structure.
- All interactive controls work, including keyboard focus and reduced motion.
- No blocking console errors, failed requests, overflow, occlusion, missing assets, or unfinished placeholders.
- All synthetic data and design targets are labelled.
- The built artifact runs offline and the export limits are documented.
- The final QA report carries a verdict backed by screenshots, audit output and interaction evidence.
