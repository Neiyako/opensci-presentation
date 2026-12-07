---
name: opensci-presentation
description: Builds art-directed, interactive, offline-capable presentation decks as real frontend artifacts (HTML/CSS/TS), not slide templates. Use for scientific talks, engineering defenses, product pitches, research reports, and any deck that must look designed rather than generated. Triggers: "做一套演示", "幻灯片", "答辩 PPT", "product pitch", "conference talk", "presentation design", "make a deck", "视觉叙事", "交互式演示". Not for editing an existing .pptx (use the pptx skill) or for a single static chart (use scientific-visualization).
license: MIT
metadata:
  version: "1.0.0"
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
4. If the user names a style, asks for a style library, or wants different looks across chapters, route to `style-atlas` after the narrative is known. Use it to pick a spine, fuse at most two styles per slide, and write a rotation schedule before building.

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
3. **Real artifact.** The deliverable must run in a browser. No placeholder slides, lorem ipsum, fake screenshots, dead buttons, or "TODO" in the final deck.
4. **Content-driven form.** Choose layout, color, type, motion, and interaction from the argument. A style that could be swapped onto any deck is a template and must be rejected.
5. **Variety with discipline.** Use multiple type voices, scales, shapes, textures, and backgrounds, but keep one grid origin, one semantic color logic, and one interaction grammar. A deck may rotate 2–6 styles from `references/style-atlas/` across chapters; a single slide may fuse at most two styles plus one accent motif. Variety is not randomness.
6. **Evidence, not vibes.** Visual quality claims require browser screenshots at the target resolution. `NOT_RUN` is not `PASS`.
7. **Offline and honest export.** The deck must work from a static build without a network. PDF export must be described honestly: print layout, fonts, animations, and interactive states have limits.
8. **License hygiene.** Record the source and license of every external asset. Do not ship commercial copyrighted material without permission.

## Working contract

- Canvas: 1600×900 logical pixels, scaled to fit. Keep the canvas fixed; never reflow a presentation into a phone layout.
- Stack: Vite + TypeScript strict + vanilla DOM/CSS; ECharts for charts; Three.js for 3D; KaTeX for math. No framework required.
- Runtime: one mount/enter/leave/dispose lifecycle per slide; abort listeners on leave; dispose charts, Three.js resources, observers, and RAF loops.
- Navigation: keyboard, wheel, touch, hash, overview, speaker notes, presenter window, fullscreen, print mode.
- QA: Playwright at 1600×900, reduced motion, console/page errors, failed requests, overflow and clipping checks, interaction checks, and visual contact sheets.
- Accessibility: visible focus, semantic buttons, `aria-pressed` for toggles, reduced-motion path, contrast targets.

## Output contract

A finished delivery includes:

1. Working deck entry (`index.html` + `main.ts` + `deck.ts` + slide modules + CSS).
2. `design-system/` tokens and shared components used by the deck; when styles rotate, `references/style-atlas/style-atlas.css` provides the `data-style` override layer.
3. `qa/` screenshots, contact sheet, and a report that lists console errors, failed requests, overflow findings, interaction results, and the rubric score.
4. Speaker notes for every slide, including timing and what not to claim.
5. A short handoff note: what is implemented, what is designed-only, what is expected, and what was not verified; for multi-style decks, the rotation schedule and fusion statement.
6. Documentation in English and Chinese when the deck is part of a public release.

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

- `references/design-principles/` — anti-template tests, hierarchy, composition rhythm, narrative structure.
- `references/visual-styles/` — 15 deep style families with rules, not mood boards.
- `references/style-atlas/` — 30 compact style recipes (70/22/8 palettes, English prompt words, type voices, material, motion, fusion pairs), a rotation playbook, generated CSS, a visual preview and 30 public-domain reference images.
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

A deck is done only when all of the following are true:

- The argument is legible without the speaker.
- The visual direction is specific to this content and survives the anti-template test.
- Every slide has a deliberate dominant composition; no three consecutive slides share the same density and structure.
- All interactive controls work, including keyboard focus and reduced motion.
- No blocking console errors, failed requests, overflow, occlusion, missing assets, or unfinished placeholders.
- All synthetic data and design targets are labelled.
- The built artifact runs offline and the export limits are documented.
- The final QA report carries a verdict backed by screenshots and interaction evidence.
