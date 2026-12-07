---
name: style-atlas
description: Selects, fuses and rotates visual styles across a deck using a 30-recipe atlas of palettes, English prompt vocabulary, type voices, materials, composition and motion. Use when a deck needs a multi-style look, chapter-to-chapter style changes, or a named aesthetic such as herbarium, ukiyo-e, Bauhaus, risograph, cyanotype, film noir or analog film editorial. Triggers: "风格库", "多风格", "风格融合", "风格轮换", "换一种风格", "style atlas", "style rotation", "aesthetic recipe", "混搭风格". Not for choosing the first visual direction (use art-direction) or turning the choice into tokens (use design-language).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Style Atlas

## Role

Turn a named aesthetic into an executable recipe, then decide where it enters, where it leaves, and what it may fuse with. The atlas is a compact layer of 30 styles; each declares a 70/22/8 palette, English prompt vocabulary, type voices that map onto the engine's 13 roles, a CSS-executable material, a composition stance, a motion language, and valid fusion partners. It supplements — never replaces — the 15 deep style families in `references/visual-styles/`.

A style is not a skin. If the same slide would work with the style swapped out, the style is decoration and must be rejected. Under the Editorial Visual Engine, `references/visual-engine/README.md` is the binding contract; each recipe also declares a background system, a type-role assignment and an asset language, and rotation preserves that spine.

## When to invoke

- The user names a style or a mood ("herbarium", "ukiyo-e", "Bauhaus", "胶片手账", "暗黑高级感").
- A deck has chapters that should feel materially different (paper → screen → light).
- A deck is visually monotone and needs a rotation plan, not more decoration on the same slide.
- Two styles must coexist on one slide or at a chapter hinge.
- A series of covers or issues needs a repeatable rotation.

## Inputs

- Content world: materials, instruments, places and rituals the subject already contains.
- Narrative acts and slide count; which act is quiet, standard or dense.
- Existing brand constraints and forbidden colors.
- Output target: projection, print/PDF, social card, or a series of issues; artifact mode (`deck` or `report`).

## The 70/22/8 rule

The palette ratio is also the style ratio:

- **70% structural style** — grid, composition, spacing, hierarchy and the dominant ground color.
- **22% material style** — ink, rules, type texture, image treatment and the secondary field.
- **8% accent style** — one motif, one color, one gesture. Never a third full style.

On one slide: at most two styles plus one accent motif. In one act: at most three styles. In one deck: 2–6 styles, with a written rotation schedule. A deck that changes style on every slide has no style.

The ratio also reads at two deeper levels:

- **Background fields:** 70% dominant ground, 22% veil or material, 8% accent bloom. The bloom is a light event, not a third palette, and background fields and blooms are not accents in the accent budget.
- **Type voices:** roughly 70% of visible text in reading/body roles, 22% in editorial and heading voices, and no more than 8% in decorative, handwritten and annotation roles (the engine's `decorative` + `handwritten` + `cjk-kai` cap).

A style that spends its 8% on a background field has no accent left for content.

Always keep a shared spine across rotations: one grid origin, the work's 2-3 background systems, its 5-15 face-role map, its 3-5 font-color systems, one asset language, one semantic color logic, one interaction grammar. Variety is permitted; incoherence is not.

## Recipe declaration and the rotation spine

A recipe is executable only when it declares three engine-facing fields:

- **Background system** — the recipe's base/ink/accent/support values mapped to the five required tokens (`--bg-base`, `--bg-glow`, `--bg-field`, `--bg-ink`, `--bg-grain`), with at least two gradient layers and one shared material motif. The work declares exactly 2-3 background systems; a style rotation selects among them and never adds a fourth.
- **Type roles** — which of the 13 engine roles the recipe voices (`references/visual-engine/type-system.md`) and which families render them. The work carries 5-15 faces with one primary role each, plus 3-5 font-color systems; a recipe supplies voice character, not a separate face count.
- **Asset language** — the recipe's image and material vocabulary (archival plates, specimen crops, map fragments, film grain, architectural photography) and its rejection rules. Copy it into the Visual Style Profile and the asset manifest's `styleProfile.imageLanguage` and `styleProfile.rules`.

These three fields form the spine. Rotation may change which face leads, which background system hosts the section and which asset motif dominates, but the work keeps the same 2-3 background systems, the same face-role map and the same asset language.

## Workflow

1. **Classify the content world.** Write one sentence: "If this deck were an object, it would be a ___." Then shortlist 3–5 atlas ids whose `best_for` and `axes` match. Read `references/style-atlas/catalog.json` or `catalog.md`; do not load all 15 deep style docs at once. For each shortlisted recipe, write its background system, type-role assignment and asset language; a recipe that cannot declare all three is not yet executable.
2. **Score the shortlist.** For each candidate, compare: material fit, palette contrast on the target display, type availability, density fit, whether it can carry the work's 5-15 faces and 2-3 background systems without collapsing into one texture, and whether the style can carry data honestly. Reject styles that only fit the cover.
3. **Choose a spine style.** One style owns the body/data pages. It must survive dense content and keep charts legible. A poster style usually cannot be the spine for a 20-slide research deck or for a style that cannot host a second background system.
4. **Choose act styles.** Assign one style to the opening, one to each major chapter hinge, or one to the close. A style may own a single full-bleed statement slide; that is a legitimate rotation unit.
5. **Write the rotation schedule.** Produce a table: slide range, style id, role (spine / act / accent), background system id, type-system ids, density mode, and the hinge transition. State the work's 5-15 face-role map and asset language once above the table; every row must stay inside them. Reject three consecutive slides with the same dominant composition even if the style rotates.
6. **Design the fusion, if two styles share a slide.** The spine supplies 70%: grid, title position, body measure, chart frame. The guest supplies 22% material and 8% motif: texture, a cut shape, a color field, a type detail. Never average two palettes; one ground wins. The guest may add a face role or an 8% bloom, but the spine's background-system set, face-role map and asset language survive. Use the `fusion_pairs` in the atlas as vetted starting points.
7. **Translate to HTML.** Add `data-style="<id>"` to a section or slide root. Consume `--style-base`, `--style-ink`, `--style-accent`, `--style-support-1..4`, and the `--style-contrast-*` values from `references/style-atlas/style-atlas.css`. Keep deck-level semantic tokens intact; style tokens override surfaces, not meaning. Load the CSS file locally; no CDN.
8. **Build the hinge.** A style change needs a material transition, not a crossfade: paper tear, ink bleed, film burn, light leak, grid wipe, page turn, shutter. Keep it under 800 ms and respect `prefers-reduced-motion`.
9. **QA the rotation.** Screenshot every style act at the target resolution. Check: contrast, text overflow, chart legibility, texture performance, card variance (0 duplicate width x height pairs, >=2 grids, >=3 shapes, 1 focal + 2-4 secondary), and whether a stranger can still name the content world. Run `node scripts/audit-visual.mjs --url <url> --name <work>` for rendered backgrounds, faces, type systems, cards and assets; run `node scripts/check-assets.mjs` for manifest scores, licenses and uniqueness. Run the anti-template test on three random slides. A code-only review cannot establish visual quality; `NOT_RUN` is never `PASS`.

## Selection rules

- Pick by the content's materials, not by the user's adjective alone. "高级" is not a style; "lacquer black, champagne rule, stepped geometry" is.
- A dark style is not automatically premium. Use it when the content has night, screen, stage, observatory or cinema.
- A paper style is not automatically academic. Use it when the content has specimens, archives, field notes or print.
- A poster style is not automatically loud. Use it when one claim must dominate.
- Do not use two paper-and-ink styles as spine and guest; they collapse into one texture. Pair across material axes instead: paper × light, ink × screen, stone × metal.
- Do not use two high-chroma styles on one slide; the accent budget disappears.
- If the palette's `--style-contrast-accent` is below 3:1, the accent is fill-only. Use it for shapes, bars, seals and large numerals, not body text. Darken it locally if it must carry text, and record the exception.
- A recipe that cannot name its background system, type roles and asset language is a mood word, not a recipe.

## Fusion rules

- **Carry / borrow:** state explicitly what the guest contributes. "Herbarium carries the grid; analog film borrows grain and a light leak at 8%." If you cannot name it, the fusion is arbitrary.
- **One ground:** the 70% base color owns the page. A guest color enters as a shape, rule, seal or 8% bloom, never as an additional background system or a second ground.
- **One type spine:** keep the spine's face-role map and reading face. A guest may add one non-body role (small caps, a handwritten label) but the work must remain within 5-15 faces and 3-5 font-color systems.
- **One asset language:** the guest may contribute a motif within the spine's image vocabulary, never a second library of imagery or a borrowed binary from another style's references.
- **One motion family:** the hinge may be material-specific; interactions stay consistent.
- **Forbidden pairs:** the atlas lists `avoid_fuse`. Respect it. Do not fuse two styles that both demand the same structural device (two diagonal systems, two competing grids).
- **Accent motif:** one 8% device per fused slide. A wax seal or a light leak — not both plus a stamp plus tape.

## Rotation patterns

- **Paper → screen → light:** herbarium / risograph → Bauhaus or terminal → film noir or celestial chart. Good for a talk that moves from field evidence to system to vision.
- **Archive → atlas → map:** herbarium → anatomical atlas → cartographic survey. Good for scientific and engineering narratives.
- **Poster → editorial → cinema:** mid-century travel → analog film → film noir. Good for brand and cultural stories.
- **Dark-mode sequence (Vol.03 preset):** film-noir-title → terminal-mainframe → celestial-chart → byzantine-mosaic. Keep one warm accent and one cool accent across the sequence; do not rotate hue randomly.
- **Six-issue series:** pair adjacent cards rather than repeating one: Monet × Herbarium, Ukiyo-e × French Café, Bauhaus × Analog Film. The next issue starts from the partner, not from zero.

## Output contract

```
STYLE SHORTLIST: ids + why
SPINE: id + why it can carry dense pages
BACKGROUND SYSTEMS: 2-3 ids + --bg-* tokens + shared material
TYPE ROLES: 5-15 faces + reading face + 3-5 font-color systems
ASSET LANGUAGE: image vocabulary + manifest path + score floor
ROTATION SCHEDULE: slide range | style id | role | background system | type systems | density | hinge
FUSION: 70% spine / 22% guest material / 8% guest motif
HTML HOOK: data-style, data-bg-system and data-type-system ids + CSS tokens used
CONTRAST NOTES: ink/base and accent/base; fill-only accents
RISKS: what may break on projector, print, or reduced motion
QUALITY GATES: C1-C10 / A1-A10 evidence + scripts run
ANTI-TEMPLATE TEST: pass/fail + reason
```

## Quality bar

- Every chosen style is traceable to the content world, not to a mood word.
- The recipe declares its background system (2-3 per work), 5-15 type faces with one primary role each, 3-5 font-color systems and an asset language; rotation preserves all three.
- The rotation schedule is written before slides are built; no per-slide improvisation.
- At most two styles on one slide and three in one act.
- The spine survives a dense data page; the guest never touches chart semantics.
- Card variance holds on every styled act: 0 duplicate width x height pairs, >=2 grids, >=3 shapes, 1 focal + 2-4 secondary.
- Assets are unique and manifest-backed: every item >=80 total with relevance >=24, 0 duplicate binaries, every `data-asset-id` resolves, 0 failed loads.
- `node scripts/check-assets.mjs` and `node scripts/audit-visual.mjs --url <url> --name <work>` have been run; output and screenshots are retained; `NOT_RUN` is never `PASS`.
- Accent below 3:1 is used as fill only.
- Every hinge has a named material transition and a reduced-motion path.
- Screenshots exist for every style act; the final verdict is evidence-based.

## Anti-patterns

- "Every slide a different style" presented as creativity.
- Fusing three full styles and calling it a system.
- Using a style's palette without its composition or material.
- A recipe that is a palette and a prompt phrase with no background system, type roles or asset language.
- Rotating background systems, face roles or asset language under one style name so the "spine" is only a label.
- Spending the 8% bloom as an accent and then adding a second accent motif.
- Filling 5-15 faces with novelty faces that never carry a role.
- Rotating hue while keeping the same card grid on every slide.
- Cards that are all one rounded rectangle in one bento grid; duplicate card sizes with no `data-card-repeat` reason.
- Reusing one image binary across cards or as both background and subject without an `approvedReuse` pair.
- A dark style used to hide weak content.
- Texture layers that cost more than the content.
- Treating the 70/22/8 ratio as a decorative gradient.
- Copying a reference poster's exact layout and calling it art direction.

## Reference loading

- `references/visual-engine/README.md` §2-5 and `background-systems.md`, `type-system.md`, `card-grammar.md`, `asset-curation.md` for the binding background, type, card and asset rules.
- `references/visual-engine/generation-workflow.md` for STEP 1-9, gates C1-C10 / A1-A10 and the verdict policy.
- `scripts/audit-visual.mjs` and `scripts/check-assets.mjs` for the automated gates.
- `references/style-atlas/catalog.json` — machine-readable recipes, axes and fusion pairs.
- `references/style-atlas/catalog.md` — human-readable index with palettes and prompt words.
- `references/style-atlas/rotation-playbook.md` — selection, fusion, rotation and HTML patterns.
- `references/style-atlas/style-atlas.css` — generated `data-style` token blocks.
- `references/style-atlas/preview.html` — visual gallery and live rotation preview.
- `references/style-atlas/assets/` — 30 public-domain / CC0 / CC BY reference images with `manifest.json` and `LICENSES.md`. Use them to judge a style's material; do not ship them inside a client deck without checking the recorded license.
- `references/visual-styles/` — deep-dive rules for the style family you chose.
- `references/color-palettes/catalog.md` — semantic palettes and chart series.

## Hand-off

Return to `art-direction` and `presentation-director`: the shortlist, spine, the 2-3 background-system ids, the 5-15 face-role map with `data-font-count`, the 3-5 font-color systems, the asset language and manifest path, rotation schedule, fusion statement, token hooks, contrast notes and risks. Pass `data-style`, `data-bg-system` and `data-type-system` ids and token names (`--style-*`, `--bg-*`, `--face-*`, `--ts-*`) to `design-language` and `frontend-engineering`; pass hinge motion to `motion-design`; pass contrast and color-vision checks to `color-design`; pass card-variance, asset-uniqueness and rotation QA evidence to `visual-qa`. Report gates C1-C10 / A1-A10 with evidence; `NOT_RUN` is never `PASS`. Do not re-explain the content concept on every slide.
