---
name: art-direction
description: Chooses a defensible, content-specific visual direction for a deck and writes it as falsifiable rules: concept, references, type voices, color fields, shape language, texture, imagery, and motion. Rejects AI-default aesthetics. Use after the narrative arc is fixed and before tokens/layout. Triggers: "视觉方向", "art direction", "风格太模板", "AI 味", "配色单一", "字体单一", "make it look designed", "visual concept". Not for building tokens (use design-language) or composing one slide (use layout-engine).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Art Direction

## Role

Find a visual world that belongs to this content. The direction must answer: if this deck were an object in the real world, what would it be? A field notebook, a control-room console, a gallery wall, a product launch stage, a patent sheet, a newspaper spread, a lab instrument, a film title sequence.

A direction is not a mood board. It is a set of rules that a developer can execute and a reviewer can falsify.

## Process

1. **Read the content's world.** List the materials, instruments, places, and rituals the content already contains. A soil-core paper suggests cores, depth, field tags, rulers, plastic bags, lab notebooks. A robotics defense suggests test rigs, wiring, tolerances, timelines, failure tables. A product pitch suggests a stage, a demo, a price, a user's hand.
2. **Write 5–7 tensions.** Examples: precise × hand-made; institutional × intimate; dense × breathing; analog × computational; public × confidential.
3. **Choose 2 style families + 1 accent language for one act.** Never three full families on one slide. When chapters should feel materially different, use `style-atlas` and write a rotation schedule: one spine style for body and data pages, 2–4 act styles at hinges, and one shared grid/type/interaction spine. Examples:
   - Scientific Journal + Swiss International + riso/field-notebook accent.
   - Technical Blueprint + Cinematic Technology + amber safety accent.
   - Premium Product Editorial + Editorial Magazine + vermillion annotation accent.
   - Botanical Herbarium + Analog Film Editorial + ochre wax-seal accent (paper × light).
4. **Define the type voices.** At least three roles: display, body/reading, data/mono. Add one human voice (handwriting, comic, kai) only if it has a job: annotation, field note, warning, or quote. Do not use a novelty font for body text.
5. **Define the color fields.** A deck needs fields, not only accents. Choose 3–5 large-surface colors (paper, ink, field hues) and 2 accents with semantic jobs. Light and dark acts should alternate, but not mechanically.
6. **Define shape and material.** Decide the stance on corners, cuts, borders, tape, stamps, torn edges, grids, halftone, grain, and shadows. Pick 3–4 recurring devices and forbid the rest.
7. **Define the image language.** Diagram-first, photo-first, texture-first, or type-first. State what is never used (e.g., stock photos of people pointing at screens, generic 3D blobs).
8. **Define motion.** One transition family, one reveal grammar, one interaction feedback language. Motion should express the argument, not decorate every element.
9. **Run the anti-template test.** Remove the logo and title. Can a stranger still identify the content world? If not, the direction is generic.

## Rules that survive review

- **Type contrast:** use at least three sizes with a real jump (e.g., 180 px display, 44 px title, 11 px caption). A deck with only 32/24/16 px looks generated.
- **Type voices:** pair a display serif or grotesque with a reading face, a mono for data, and at most one human mark. Do not set a whole deck in one neutral sans.
- **Color fields:** every few slides should change the dominant field (paper → ink → ochre → blue). A deck that is 90% white cards is not art-directed.
- **Backgrounds:** each slide needs a background decision: field color, gradient light, grid, halftone, rings, ghost type, or texture. "White with cards" is a non-decision.
- **Shapes:** avoid every container being a rounded rectangle. Mix cut corners, tickets, tags, arches, torn paper, rules, and open fields. Keep one geometric logic.
- **Decoration:** decoration must carry meaning or mood. A stamp says status; a tape says "temporary evidence"; a ring says "field"; a ghost numeral says "chapter". Do not scatter icons.
- **Density:** dense pages should look intentionally dense, not cramped. Quiet pages should have one strong object, not an empty card grid.
- **One weird thing per act:** a rotated note, an oversized numeral, a color block that breaks the grid, a hand annotation. Discipline makes the weirdness readable.

## Style fusion and rotation

Read `references/style-atlas/catalog.md` when the user names a style or asks for multiple looks. The atlas holds 30 recipes with a 70/22/8 palette, English prompt vocabulary, type voices, material, composition, motion and fusion partners.

- **One spine, not one skin.** The spine style owns 70% of the deck: grid origin, type roles, body measure, chart frame, interaction grammar. Act styles enter only at chapter hinges.
- **70/22/8 applies to style too.** 70% structural style, 22% material style (ink, texture, image treatment), 8% accent motif. Never average two palettes; one ground wins.
- **Limits.** At most two styles on one slide, three in one act, 2–6 in one deck. A style change needs a hinge and a material transition, not a crossfade.
- **No per-slide improvisation.** Write the rotation schedule before building slides. A deck that changes style on every slide has no style.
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
CONCEPT: one sentence
WORLD: materials / places / instruments
TENSIONS: 5–7 pairs
STYLE FAMILIES: two per slide/act + one accent
STYLE ATLAS: spine id + act ids + rotation schedule (if multi-style)
TYPE VOICES: display / reading / data / human
COLOR FIELDS: 3–5 surfaces + 2 semantic accents
SHAPE & MATERIAL: 3–4 recurring devices
IMAGE LANGUAGE: what and what never
MOTION: transition / reveal / feedback
ANTI-TEMPLATE TEST: pass/fail + reason
```

## Quality bar

- A stranger can name the content world from three random slides.
- At least three type voices and a real scale jump.
- At least three background treatments across the deck.
- No more than two accent hues per slide, excluding data series.
- Every decorative device has a stated job.
- The direction can be executed with the available fonts and assets, offline.

## Handoff

Pass the concept, rules, type voices, color fields, shape language, and anti-template result to `design-language`. If the deck rotates styles, pass the spine/act ids, rotation schedule and fusion statement to `style-atlas`, then to `design-language` and `layout-engine`. Pass the slide-level variation map to `layout-engine`. Do not re-litigate the direction on every slide.
