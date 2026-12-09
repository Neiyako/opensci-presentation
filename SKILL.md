---
name: opensci-presentation
description: Builds art-directed, interactive, offline-capable presentation decks and editorial reports as real frontend artifacts (HTML/CSS/TS), not slide templates. Drives every work through the Editorial Visual Engine (artifact mode, background systems, type roles, card grammar, strict asset curation) and the V3 Presentation Engine (speaker-driven fragments, presenter sync, Three.js scene library, keyboard-operable interaction components, performance audits). Use for scientific talks, engineering defenses, product pitches, research reports, and editorial pages that must look designed rather than generated. Triggers: "做一套演示", "幻灯片", "答辩 PPT", "product pitch", "conference talk", "presentation design", "make a deck", "视觉叙事", "交互式演示". Not for editing an existing .pptx (use the pptx skill) or for a single static chart (use scientific-visualization); when the deliverable must be an editable .pptx, route through `pptx-export` after the deck is designed.
license: MIT
metadata:
  version: "3.0.0"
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

## ACQAS — mandatory execution contract

Every work runs through the Agent Compliance & Quality Assurance System in `references/acqas/`. It is a release gate, not a suggestion. The six phases are mandatory and each leaves a file the gate can check:

- **Phase 0 — read the specs.** Record the modules you actually read in `qa/acqas/<work>/loading.json`; each entry quotes at least two rules verbatim from the file. A paraphrase or a module name without quotes fails validation.
- **Phase 1 — parse the request.** Store the request verbatim as `request.md`, create a `requirements.json` with `R###` ids, priorities, plans, verification methods, implementation paths, evidence paths and a status. `IMPLEMENTED` is not `VERIFIED`.
- **Phase 2 — plan.** `plan.md` carries the artifact mode, art direction, narrative, layout, asset, motion, interaction, presentation, performance and verification plans. A motion plan names an ambient system or records why the work is deliberately static.
- **Phase 3–4 — implement and verify in a real browser.** Every slide/page, both report viewports, motion, interaction, presenter, performance and offline evidence when the work touches them. Source checks never substitute for browser evidence.
- **Phase 5 — fix the cause.** Every defect is recorded and rerun; no fix is just a sentence in the report.
- **Phase 6 — accept.** The pre-delivery critic hunts for defects in function, visual, motion and engineering; `acqas scan` catches forbidden shortcuts; `acqas gate` computes the verdict; `acqas report` writes the delivery report.

Modes: `STRICT` is the default. `BALANCED` and `RAPID` require an explicit user request, recorded simplifications, and never change what counts as evidence. `RAPID` must be labelled `PROTOTYPE` and cannot return `PASSED`.

Commands:

```bash
node scripts/acqas.mjs init --work <id> --mode strict --artifact deck --request <file>
node scripts/acqas.mjs validate --work <id>
node scripts/acqas.mjs scan --work <id>
node scripts/acqas.mjs gate --work <id>
node scripts/acqas.mjs report --work <id>
node scripts/acqas.mjs selftest
```

`validate` rejects a missing module quote, a stale evidence file, a removed or downgraded requirement without a user amendment, a changed request hash, a self-approved MUST exemption, and a `RAPID` work without the prototype flag. `gate` returns only `PASSED`, `PASSED WITH LIMITATIONS`, `FAILED` or `BLOCKED`. A missing audit is `NOT_RUN`, never a pass. Read `references/acqas/README.md` first; it owns the protocol, manifest, modes, forbidden shortcuts, module matrix, critic and report.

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

## Presentation Engine (V3)

`references/presentation-engine/README.md` is the V3 runtime contract: time, interaction and space. It owns fragments (`engine/src/steps.ts`), presenter sync (`engine/src/presenter.ts`), the interaction components (`engine/src/interact.ts`), the Three.js scene library (`engine/src/scenes.ts`), the V3 background/container/layout systems and the performance audit contract.

- Read `fragments.md` before adding `[data-step]`; read `presentation.md` before a live talk.
- `interactions.md` and `scenes.md` own component/scene APIs, fallback and disposal.
- `backgrounds.md`, `containers.md` and `performance.md` extend the visual-engine rules; when they conflict with `references/visual-engine/`, the visual-engine contract wins for composition, this directory wins for runtime behavior.

## Motion Design Engine (V5)

`references/presentation-engine/motion-engine.md` is the continuous-motion contract. One `MotionOrchestrator` per deck owns the clock, pointer, pause reasons, reduced-motion state and quality tier; every canvas, SVG and Three.js surface registers a ticker instead of starting its own loop.

- Five visual layers: ambient background, geometric (particles/lines), content (kinetic type/scroll), spatial (Three.js), interaction. The scheduler runs four runtime priorities: primary, secondary, ambient, interaction.
- Modules: `particles.ts` (ambient/flow/network/morph/interactive/scientific), `lines.ts` (SVG draw, flowing paths, network, radar/grid), `background.ts` (9 modes), `kinetic.ts` (CJK word segmentation), `scroll.ts`, `cinematic.ts`, `three-lines.ts`.
- Three tiers (`high`/`balanced`/`lite`) gate particle count, DPR, ambient surfaces, WebGL and link density. `prefers-reduced-motion` renders static frames and disables ambient entirely.
- Global switch: `M` in a deck or `deck.setMotion()`, persisted in `localStorage`. Page transitions can be skipped with Next; `deck.skipTransition()` is explicit.
- `gallery.html` hosts 15 runnable demos with play/pause/reset/params; `npm run motion:audit` writes `qa/motion/REPORT.md`.
- Do not stack decoration without a content job; at most one primary motion per slide.

## Routing table

| Need | Skill |
| --- | --- |
| Compliance protocol, requirement manifest, release gate | `references/acqas/`; `scripts/acqas.mjs` |
| Intake, plan, sequencing, final gate | `presentation-director` |
| Extract claims, evidence, uncertainty from source material | `content-analysis` |
| Turn material into a narrative arc and slide beats | `storytelling` |
| Choose a defensible visual direction | `art-direction` |
| Select, fuse and rotate named styles across chapters | `style-atlas` |
| Turn direction into tokens and a visual grammar | `design-language` |
| Compose a single slide with hierarchy and rhythm | `layout-engine` |
| Typography, CJK typesetting, font pairing | `typography` |
| Color systems, contrast, semantic palettes | `color-design` |
| Motion, transitions, choreography, fragments | `motion-design`; `references/presentation-engine/motion-engine.md`, `fragments.md` |
| Interaction models, state, discoverability | `interaction-design`; `references/presentation-engine/interactions.md` |
| Charts, diagrams, scientific integrity | `scientific-visualization` |
| Infographics and explanatory graphics | `infographic-design` |
| 3D scenes, spatial diagrams, WebGL | `three-dimensional`; `references/presentation-engine/scenes.md` |
| Runtime architecture, offline, performance | `frontend-engineering`; `references/presentation-engine/performance.md` |
| Navigation, presenter mode, print/PDF | `presentation-navigation`; `references/presentation-engine/presentation.md` |
| Editable PowerPoint handoff (.pptx) | `pptx-export`; `scripts/export-pptx.mjs` |
| Browser visual QA and the 100-point rubric | `visual-qa`; `references/presentation-engine/performance.md` |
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
11. **Fragments where the argument has order.** Every deck with a live talk defines `[data-step]` fragments on at least 3 slides. A fragment is a claim, method or limit the speaker reveals; it is not an entrance animation and not decoration.
12. **Steps are skippable.** `Shift + →` must reach the final state, `Shift + ←` must leave the slide, `deck.finishSteps()` must work, and every step must have a presenter jump path. A slide must still make sense when its fragments are skipped.
13. **Scenes answer a question.** Every Three.js scene states the content question it makes visible in the build notes, maps geometry/values to content, and ships a WebGL fallback plus a caption. A rotating object with no argument is a defect and must be replaced by a chart, diagram or plate.
14. **Interactions are keyboard-operable with feedback.** Every control must be reachable and usable by keyboard, expose its state (`aria-selected`, `aria-expanded`, `aria-pressed`, `aria-live` or an equivalent), have a readable static default, and respect reduced motion.
15. **Notes never enter the audience canvas.** Speaker notes live in `SlideMeta.notes`; they render only in the presenter window or the on-deck notes overlay. No speaker-only text, timing or answer key inside a slide factory's visible markup.
16. **WebGL decks need a performance audit.** A deck with any WebGL scene must record `scripts/perf-audit.mjs` evidence (or a documented manual trace: FPS, navigation latency, heap/memory after two passes, fallback behavior). `NOT_RUN` is not a pass.
17. **ACQAS is the release gate.** Every work carries `qa/acqas/<work>/` with `request.md`, `requirements.json`, `loading.json`, `plan.md`, `critic.json`, `gate.json` and `delivery-report.md`. `gate.json` must be `PASSED` or `PASSED WITH LIMITATIONS`; a MUST that is only `IMPLEMENTED`, a stale audit, a missing module quote, a self-approved exemption, or a critical forbidden-shortcut finding blocks release. Prose cannot override the gate.
18. **PPTX is a native rebuild, not a screenshot.** When a `.pptx` is a hard deliverable, design for export before layout: real text, shapes, images and charts, with an explicit static state. Use `pptx-export` and `scripts/export-pptx.mjs`; a full-slide picture, a printed HTML page pasted as an image, or a slide-sized PDF page fails verification. Read the fidelity report and record every approximation as `CONDITIONAL_PASS`; `NOT_RUN` is not a pass.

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
9. A step plan: which slides carry fragments, what each step reveals, and how the deck behaves when steps are skipped.
10. Presenter evidence: presenter window or notes fallback exercised, notes kept out of the audience canvas, timer/black screen checked; for WebGL decks, the scene purpose statements and the performance evidence (or a named `NOT_RUN`).
11. ACQAS package: `qa/acqas/<work>/request.md`, `requirements.json`, `loading.json`, `plan.md`, `critic.json`, `forbidden.json`, `gate.json`, `delivery-report.md`, plus the per-work motion/interaction/presenter/fragment evidence the manifest names.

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
- `references/presentation-engine/` — the runtime contract: fragments/steps, presenter mode and recovery, interaction components, Three.js scenes, V3 backgrounds, containers/layouts, performance budgets, the V5 Motion Design Engine and audit verdicts. Read `README.md` first; it owns time, interaction and space.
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
- `references/acqas/` — the Agent Compliance & Quality Assurance System: execution protocol, requirement manifest, compliance modes, forbidden shortcuts, module-loading matrix, pre-delivery critic and delivery report. Read `README.md` first; `scripts/acqas.mjs` is the release gate. `audit-2026-12.md` is the open gap register and must not be reported as closed without the corresponding gate.
- `references/visual-assets/` — sources, licenses, attribution.

## Definition of done

A work is done only when all of the following are true:

- The argument is legible without the speaker.
- The visual direction is specific to this content and survives the anti-template test.
- All C1–C10 composition gates and A1–A10 asset gates PASS with recorded audit output; nothing is `NOT_RUN` at release.
- 0 duplicate assets (except a documented `approvedReuse` narrative pair); every asset scores ≥80 with relevance ≥24 and occupies one unique slot.
- A `report` has no horizontal overflow and no clipped text at 390 px; a `deck` scales cleanly at 1600×900 and 1280×720.
- Every page or slide has a deliberate dominant composition; no three consecutive pages share the same density and structure.
- A live talk deck defines fragments on at least 3 slides; every step has a purpose, a presenter jump path, and a skip path (`Shift + →` / `finishSteps`) that still leaves a legible slide.
- The presenter window (or the documented notes fallback) has been exercised; notes are absent from the audience canvas; timer, black screen and step sync behave.
- Every Three.js scene names its content question, ships a WebGL fallback and a caption, pauses on leave, disposes its GPU resources, and has been visited twice with stable memory.
- All interactive controls work, including keyboard focus, state feedback and reduced motion.
- A deck with WebGL has recorded performance evidence (FPS, navigation latency, memory after two passes, fallback behavior) and a verdict; `NOT_RUN` blocks release.
- No blocking console errors, failed requests, overflow, occlusion, missing assets, or unfinished placeholders.
- All synthetic data and design targets are labelled.
- The built artifact runs offline and the export limits are documented.
- The final QA report carries a verdict backed by screenshots, audit output and interaction evidence.
- ACQAS `gate.json` is `PASSED` or `PASSED WITH LIMITATIONS`; the delivery report's counts and verdict match it; no MUST is `IMPLEMENTED`, `IN_PROGRESS`, `NOT_STARTED` or self-exempted; no required audit is `NOT_RUN`; no evidence is stale; no critical forbidden-shortcut finding is open.
