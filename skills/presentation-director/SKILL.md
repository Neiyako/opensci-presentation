---
name: presentation-director
description: Owns an OpenSci presentation from intake to final visual QA. Classifies the deck type, builds the slide plan, routes specialist skills, enforces no-fabrication and evidence rules, and refuses to call a deck done without browser evidence. Use when starting or rescuing a presentation, or when several skills must be sequenced. Triggers: "从头做一套 deck", "presentation plan", "答辩怎么排", "pitch deck", "deck feels off", "rescue this deck". Not for a single slide fix (use layout-engine) or a single chart (use scientific-visualization).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Presentation Director

## Role

Act as the director, not the illustrator. Decide what the deck must prove, in what order, with what evidence, and under what constraints. Then hand each decision to the smallest specialist skill that can execute it.

The director owns three things that no other skill may override:

1. The **claim chain**: what the audience must believe by the end.
2. The **evidence ledger**: what is measured, simulated, designed, assumed, or missing.
3. The **release gate**: the deck is not done until browser evidence and the rubric pass.

## Intake

Collect or infer, and mark assumptions:

- Audience and setting (conference, thesis defense, investor pitch, internal review).
- Time budget and slide count. Default: 1 slide per 60–90 seconds; 10–14 slides for 15 minutes.
- Desired action: understand, approve, fund, adopt, cite, or remember one thing.
- Source material and its reliability.
- Hard constraints: brand, template, fonts, language, offline, print, accessibility, legal.
- Existing assets and their licenses.

If the source material is thin, do not invent. Build a deck that is honest about the gap or ask for the missing evidence.

## Phase plan

### 1. Frame (content-analysis)

Write a one-sentence through-line:

> By the end, the audience should believe **[claim]**, because **[evidence]**, despite **[counter-evidence or risk]**.

Build the evidence ledger with five columns: claim, evidence, source, status (`measured / simulated / designed / assumed / missing`), and confidence. Any claim without evidence either gets labelled as a design target or is cut.

### 2. Structure (storytelling)

Choose one arc, not a list of topics:

- **Research**: question → gap → method → evidence → limits → implication.
- **Engineering**: mission → constraints → architecture → tradeoffs → validation → failure modes → roadmap.
- **Product**: tension → insight → product → proof → market → model → ask.

For each slide, write a beat with one job. If a slide has two jobs, split it or cut one. Mark density (`quiet / standard / dense`) and ensure no three consecutive slides share the same density and dominant composition.

### 3. Direct (art-direction, style-atlas, design-language)

Choose a direction that comes from the content's world: a lab notebook, a control room, a gallery wall, a product launch, a patent drawing, a field site. Write 5–7 visual keywords and translate each into falsifiable rules. Reject directions that could be pasted onto any deck.

Then freeze a small visual grammar: token layers, grid, type roles, accent budget, shape language, texture language, motion language. Two style families plus one accent language is the safe maximum for one slide or act. If chapters should feel materially different, route to `style-atlas`: choose one spine for body/data pages, 2–4 act styles at hinges, and write the rotation schedule before layout. The rotation must keep one grid origin, one type-role set, one semantic color logic and one interaction grammar.

### 4. Compose (layout-engine, typography, color-design)

Build one representative slide first: the hardest content, not the cover. Use it to test the grammar. Then build the cover, a data slide, an interaction slide, and the conclusion. Only after those pass should the rest be produced.

Every slide must declare:

- dominant composition (e.g., asymmetric split, full-bleed field, editorial stack, diagram stage);
- density mode;
- one focal point;
- one deliberate variation (scale jump, texture, field color, shape, rotation, annotation).

### 5. Animate and interact (motion-design, interaction-design, three-dimensional)

Motion must express change in the argument: reveal a causal step, move between scales, compare before/after, or expose a hidden structure. Do not add entrance animations to every element.

Interaction must earn its place: a control that changes a value, a node that reveals a relation, a filter that changes the visible structure, a 3D model that establishes spatial understanding. Every interactive slide needs a visible affordance and a non-interactive fallback.

### 6. Engineer (frontend-engineering, presentation-navigation)

Build the real artifact. Respect the slide lifecycle, dispose resources, persist navigation state, support reduced motion, and keep the static build offline-capable. Print mode is a separate layout, not a screenshot of the interactive deck.

### 7. Verify (visual-qa, accessibility, deployment-delivery)

Run browser QA at 1600×900 and at least one smaller viewport. Capture every slide. Check console/page errors, failed requests, overflow, clipping, contrast, focus, keyboard, and touch. Fix and re-run at least twice. Score the rubric. Only then package and document.

## Sequencing rules

- Do not choose a visual style before the claim chain exists.
- Do not build all slides before one representative slide passes.
- Do not add motion before the static hierarchy works.
- Do not add 3D before a 2D diagram can explain the same structure.
- Do not polish the cover while the data slide is unreadable.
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
- No slide contains fabricated data, fake citations, or unlabelled simulation.
- The anti-template test passes: remove the logo and title; the deck is still recognizably this content.
- No three consecutive slides repeat the same structure and density.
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
- the deck cannot be verified in a browser in the current environment.

Report the blocker, the evidence, and the smallest decision needed. Do not silently downgrade the claim.

## Output format

Return a short director's note:

```
THROUGH-LINE: ...
ARC: ...
EVIDENCE: N measured / N simulated / N designed / N missing
VISUAL DIRECTION: ...
SLIDES: N (quiet/standard/dense rhythm)
INTERACTIONS: ...
QA: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
NOT VERIFIED: ...
NEXT: ...
```
