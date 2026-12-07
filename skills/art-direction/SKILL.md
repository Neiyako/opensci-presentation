---
name: art-direction
description: Chooses a defensible, content-specific visual direction for a deck or editorial report and writes it as falsifiable rules: concept, 1–2 design languages, Visual Style Profile, 2–3 background systems, 5–15 type roles, 3–5 font-color systems, card/grid plan, asset plan, shape language, texture, imagery, and motion. Rejects AI-default aesthetics. Use after the narrative arc is fixed and before tokens/layout. Triggers: "视觉方向", "art direction", "风格太模板", "AI 味", "配色单一", "字体单一", "make it look designed", "visual concept". Not for building tokens (use design-language) or composing one slide (use layout-engine).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Art Direction

## Role

Find a visual world that belongs to this content. The direction must answer: if this work were an object in the real world, what would it be? A field notebook, a control-room console, a gallery wall, a product launch stage, a patent sheet, a newspaper spread, a lab instrument, a film title sequence.

A direction is not a mood board. It is a set of rules that a developer can execute and a reviewer can falsify. `references/visual-engine/art-direction.md` owns STEP 1–2 acceptance and the handoff object; this skill supplies the method and the judgment.

## Process

Follow the engine's STEP 1–2. Every output below exists before tokens or layout; `references/visual-engine/generation-workflow.md` §2 is the pre-build checklist.

### STEP 1 — Content analysis

1. **Read the content's world.** List at least eight concrete materials, instruments, places, and rituals the content already contains. A soil-core paper suggests cores, depth, field tags, rulers, plastic bags, lab notebooks. A robotics defense suggests test rigs, wiring, tolerances, timelines, failure tables. A product pitch suggests a stage, a demo, a price, a user's hand.
2. **Fix the artifact mode.** `deck` (fixed 1600×900 canvas, scaled) or `report` (responsive desktop + mobile). A phone-first brief uses `report`; declare the mode on `<html data-artifact>`.
3. **Write the through-line and ledger.** One sentence: "By the end the audience should believe **[claim]**, because **[evidence]**, despite **[risk]**." Build a claim–evidence ledger; every claim statused `measured / simulated / designed / assumed / missing`. No fabricated number, quote, citation or asset leaves this step.
4. **Map density, hierarchy and reading goal.** Per page quiet / standard / dense (≥3 densities, no 3 consecutive equal); 1 primary claim and ≤3 secondary; name what changes in the audience's head.

### STEP 2 — Direction

5. **Write 5–7 tensions.** Each maps to an executable rule. Examples: precise × hand-made; institutional × intimate; dense × breathing; analog × computational; public × confidential.
6. **Choose 1–2 design languages.** Commit one primary language and at most one secondary at chapter hinges; both must trace to a material in the inventory, never a mood word. `style-atlas` permits 2–6 recipes per work; the engine narrows that to 1–2, and a brief demanding more is a recorded exception with a rotation schedule written before layout. Examples:
   - Scientific Journal + riso/field-notebook accent.
   - Technical Blueprint + amber safety accent.
   - Premium Product Editorial + vermillion annotation accent.
   - Botanical Herbarium + ochre wax-seal accent (paper × light).
7. **Write the Visual Style Profile.** One object, frozen before layout: primary/secondary style, 3–5 palette hexes, material, light, imageLanguage, composition, 3–8 falsifiable bans ("no stock people", "no 3D renders"). Copy it verbatim into `assets.manifest.json → styleProfile`.
8. **Plan backgrounds.** 2–3 named work-level systems, each with base/glow/field/ink tokens, at least two gradient layers or a gradient plus SVG material, the 70/22/8 field, one hue thread and one material family; every system carries a scrim for body copy (`references/visual-engine/background-systems.md`). Assign systems per section and declare boundaries. Per-section decisions stay; per-slide background improvisation does not.
9. **Plan type roles.** 5–15 families actually rendered, each with one primary role from the engine role table and at most one adjacent role (`references/visual-engine/type-system.md`). Fix the body reading face first; plan Latin and CJK separately. Fewer than 5 or more than 15 distinct families is a failure. No paragraph in mono, decorative, condensed or handwritten.
10. **Plan font-color systems.** 3–5 named combinations of family + color + weight + tracking + surface (`ink-on-paper`, `chalk-on-cyan`, `ochre-annotation`, `ivory-on-noir`, `vermillion-emphasis`). Declare them with `data-type-system`; not per-paragraph colors.
11. **Plan cards and grids.** Per page: card kinds with one job each, ≥2 grid structures, ≥3 shapes, 1 focal + 2–4 secondary cards, one floating block, density rhythm and reading path. Follow `references/visual-engine/card-grammar.md`; 0 duplicate width×height pairs.
12. **Plan assets.** Slots by role; count target (3–6 single page, 8–15 at 3–5 pages, 12–25 at 6–10 pages); per-slot brief: subject + object + style + trait (`references/visual-engine/asset-curation.md`). Score candidates ≥80 with relevance ≥24, dedupe, and start the manifest before the first `<img>`; one binary, one slot.
13. **Define shape and material.** Decide the stance on corners, cuts, borders, tape, stamps, torn edges, grids, halftone, grain, and shadows. Pick 3–4 recurring devices and forbid the rest.
14. **Define motion.** One transition family, one reveal grammar, one interaction feedback language. Motion should express the argument, not decorate every element.
15. **Run the anti-template test.** Remove the logo and title. Can a stranger still identify the content world? If not, return to STEP 1 materials — not to a new palette.

## Rules that survive review

- **Type contrast:** use the engine role scale with a real jump (e.g., 180 px display, 44 px title, 11 px caption). A work with only 32/24/16 px looks generated.
- **Type roles:** 5–15 faces per work, each with one primary role from the engine role table and at most one adjacent role. The body reading face is fixed before composition; decorative, handwritten, condensed and mono never carry paragraphs. Do not set a whole work in one neutral sans.
- **Color fields:** every few sections should change the dominant field (paper → ink → ochre → blue). A work that is 90% white cards is not art-directed. Name 3–5 font-color systems so family, color, weight, tracking and surface move together.
- **Background systems:** 2–3 named systems per work, each with at least two gradient layers or a gradient plus SVG material, one hue thread, one material family, the 70/22/8 field and a scrim for body copy. Assign them per section with deliberate boundaries; a per-slide gradient is not a system. "White with cards" is a non-decision.
- **Shapes:** avoid every container being a rounded rectangle. Card variance is a gate: 0 duplicate width×height pairs, ≥2 grid structures, ≥3 shapes, 1 focal + 2–4 secondary. Mix cut corners, tickets, tags, arches, torn paper, rules, and open fields. Keep one geometric logic.
- **Decoration:** decoration must carry meaning or mood. A stamp says status; a tape says "temporary evidence"; a ring says "field"; a ghost numeral says "chapter". Do not scatter icons.
- **Density:** dense pages should look intentionally dense, not cramped. Quiet pages should have one strong object, not an empty card grid.
- **One weird thing per act:** a rotated note, an oversized numeral, a color block that breaks the grid, a hand annotation. Discipline makes the weirdness readable.

## Style fusion and rotation

Read `references/style-atlas/catalog.md` when the user names a style or asks for multiple looks. The atlas holds 30 recipes with a 70/22/8 palette, English prompt vocabulary, type voices, material, composition, motion and fusion partners.

- **One spine, not one skin.** The spine style owns 70% of the work: grid origin, type roles, body measure, chart frame, interaction grammar. Act styles enter only at chapter hinges.
- **70/22/8 applies to style too.** 70% structural style, 22% material style (ink, texture, image treatment), 8% accent motif. Never average two palettes; one ground wins.
- **Limits.** 1–2 design languages per work: one primary spine and at most one secondary at chapter hinges; at most two on one slide. `style-atlas` permits 2–6 recipes per work; the engine narrows that to 1–2, and a brief demanding more is a recorded exception with a rotation schedule written before layout. A style change needs a hinge and a material transition, not a crossfade.
- **No per-page improvisation.** Write the rotation schedule before building pages. A work that changes style on every page has no style.
- **Keep the spine.** Rotating hue, texture or composition is allowed; rotating the grid, type roles, semantic color logic or interaction grammar is not.
- **Evidence.** Screenshot every style act. A style that only survives on the cover is not a direction.

## Anti-template checklist

Reject the direction if it contains:

- purple-blue gradient + glassmorphism + rounded cards;
- title + three equal cards + icons, repeated;
- the same fade-up on every element;
- one font family at three sizes;
- a white background on every slide;
- decorative icons with no informational job;
- a "team" slide with circular avatars and no argument;
- generic 3D blobs or floating spheres with no spatial meaning;
- stock photography of people pointing at screens;
- a "modern" gradient mesh with no relation to the content.

## Output

```
MODE: deck | report
CONCEPT: one sentence
WORLD: materials / places / instruments
TENSIONS: 5–7 pairs
DESIGN LANGUAGES: primary + secondary (if any) + accent motif
STYLE PROFILE: {primaryStyle, secondaryStyle, palette, material, light, imageLanguage, composition, rules}
BACKGROUND SYSTEMS: 2–3 ids + tokens + section map
TYPE ROLES: N faces (5–15) + one primary role each + body face + CJK decision
FONT-COLOR SYSTEMS: 3–5 ids
CARD/GRID PLAN: per-page summary + grids + shapes + focal + floating blocks
ASSET PLAN: slots, roles, count target, search briefs
STYLE ATLAS: spine id + hinge ids + rotation schedule (if a secondary language exists)
SHAPE & MATERIAL: 3–4 recurring devices
IMAGE LANGUAGE: what and what never
MOTION: transition / reveal / feedback
ANTI-TEMPLATE TEST: pass/fail + reason
GATES: C1–C10 / A1–A10 in references/visual-engine/generation-workflow.md
```

## Quality bar

- A stranger can name the content world from three random pages.
- 5–15 faces, each with one primary role; a fixed body face; a real scale jump.
- 2–3 background systems per work, each with depth, material and a text scrim; assigned per section.
- 3–5 named font-color systems, each a family + color + weight + tracking + surface combination.
- Card/grid plan: 0 duplicate width×height pairs, ≥2 grids, ≥3 shapes, 1 focal + 2–4 secondary.
- Asset plan: unique slots; every asset scores ≥80 with relevance ≥24; 0 duplicate binaries.
- No more than two accent hues per page, excluding data series.
- Every decorative device has a stated job.
- The direction can be executed with the available fonts and assets, offline.
- C1–C10 and A1–A10 are cited with evidence; `NOT_RUN` is not a pass.

## Handoff

Pass MODE, the Visual Style Profile, background systems, type roles, font-color systems, card/grid plan and asset plan to `design-language`, `typography`, `layout-engine` and `visual-assets`. If design languages rotate, pass the spine id, hinge ids, rotation schedule and fusion statement to `style-atlas`, then onward. Pass the per-page variation map to `layout-engine`. Do not re-litigate the direction on every page.
