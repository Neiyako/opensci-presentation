# Style Rotation Playbook

How to choose, fuse and rotate styles from `catalog.json` without turning a deck into a costume party. This file is the execution companion to `skills/style-atlas/SKILL.md`; the skill owns the decision, this file owns the mechanics.

## 0. The one-sentence test

Before choosing anything, finish this sentence:

> "If this deck were an object in the real world, it would be a ______."

A field notebook, a herbarium folio, a risograph zine, a control-room console, a gallery wall, a film title card, a patent sheet, a survey map, a café poster. If the sentence is vague ("a modern presentation"), stop and return to `content-analysis` / `art-direction`.

## 1. Selection: from content world to 3–5 candidates

Filter the atlas in this order:

1. **Material** — what the content is made of: paper, pigment, ink, light, screen, fabric, stone, metal.
2. **Density** — quiet, standard, dense. A poster style can open a deck but rarely carry a 12-slide data section.
3. **Chroma / tone** — muted, balanced, vivid, dark. Match the room, the projector and the subject.
4. **Era** — historical, modern, contemporary, future. Do not use a future style for a historical archive without a reason.
5. **Best-for tags** — check that at least two apply to the actual content, not to the client's industry.

Write the shortlist with a reason per id. Reject any candidate that only fits the cover.

## 2. Roles: spine, act, accent

| Role | Share | Job | Rules |
|---|---|---|---|
| Spine | 70% | Body, data, reading pages | Must survive dense content and keep charts legible; owns grid, type roles, interaction |
| Act | 22% | Opening, chapter hinge, close | May be a single full-bleed statement; carries the material change |
| Accent | 8% | One motif, one color, one gesture | Never a third full style; appears once per act |

A 10–14 slide deck usually needs **one spine + two or three act styles**. A 6-card social series can be **six act styles** with no spine, because each card is a complete unit — but the series still needs one shared grid, type role set and color logic.

## 3. Rotation schedule

Write this table before building slides. If it cannot be written, the direction is not ready.

| Slides | Style id | Role | Density | Hinge in |
|---|---|---|---|---|
| 1 | `botanical-herbarium` | act | quiet | none (cold open) |
| 2–4 | `botanical-herbarium` | spine | standard | paper settle |
| 5 | `cartographic-survey` | act | dense | contour wipe |
| 6–8 | `cartographic-survey` | spine | dense | graticule draw |
| 9 | `celestial-chart` | act | quiet | eclipse / radial mask |
| 10–11 | `celestial-chart` | spine | standard | star-field fade |
| 12 | `analog-film-editorial` | act | quiet | shutter / light leak |

Rules:

- No three consecutive slides with the same dominant composition, even when the style rotates.
- A style change must land on a **hinge**: chapter divider, full-bleed statement, or a deliberate page turn.
- Do not change style mid-argument. Change it when the argument changes act.
- Keep at least one **return**: a late slide reuses the opening style or palette so the deck closes visually.

## 4. Fusion: 70 / 22 / 8, applied to style

The user-supplied cards use 70% ground / 22% ink / 8% accent. The same ratio governs style fusion:

- **70% structural style** — grid origin, composition, spacing, hierarchy, dominant ground.
- **22% material style** — ink texture, rules, type detail, image treatment, secondary field.
- **8% accent style** — one motif: a wax seal, a light leak, a stamp, a cut shape, a scanline.

Never average two palettes. One ground wins. The guest enters as a shape, a texture layer, a rule system or a single type detail.

### Vetted fusion pairs

See `fusion_pairs` in `catalog.json` for the current list. Each pair names what the first style **carries** and what the second **borrows**. Typical patterns:

| Spine | Guest | Carry | Borrow |
|---|---|---|---|
| `botanical-herbarium` | `analog-film-editorial` | specimen grid, serif labels | 35mm grain, warm light leak |
| `bauhaus-geometric` | `french-cafe-screenprint` | geometric mass, primary blocks | matte ink, 1–2px misregistration |
| `ukiyo-e-woodblock` | `midcentury-travel` | flat planes, carved line | optimistic destination color |
| `cartographic-survey` | `risograph-zine` | contour grid, coordinates | spot-ink overprint, paper tooth |
| `celestial-chart` | `terminal-mainframe` | radial chart, gilded labels | phosphor accent, scanline at 4% |
| `film-noir-title` | `art-deco-metropolis` | chiaroscuro, condensed caps | stepped frame, champagne rule |

If a pair is not in the atlas, run the same test: can you name the 22% material and the 8% motif? If not, do not fuse.

## 5. HTML implementation

### 5.1 Load the generated tokens

```html
<link rel="stylesheet" href="./references/style-atlas/style-atlas.css" />
```

### 5.2 Apply a style to a slide

```html
<section class="slide" data-style="botanical-herbarium">
  <header class="slide__head">
    <p class="kicker">SPECIMEN 03</p>
    <h2>沿海拔梯度的物种替换</h2>
  </header>
  <div class="field" style="background: var(--style-support-1)"></div>
  <span class="seal" aria-hidden="true"></span>
</section>
```

```css
.slide[data-style] {
  background: var(--style-base);
  color: var(--style-ink);
}
.slide .seal {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--style-accent);
  /* accent/base may be < 3:1 — this is a fill, not text */
}
```

### 5.3 Fuse a guest material

Put `data-style` on the motif wrapper, not on the slide root. This scopes the guest tokens without replacing the spine's ground.

```html
<section class="slide" data-style="botanical-herbarium">
  <div class="guest-grain" data-style="analog-film-editorial" aria-hidden="true"></div>
  <!-- spine content -->
</section>
```

```css
.guest-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.08;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,..."); /* generated grain tile */
}
```

### 5.4 Hinge transitions

| Material | Technique | Duration |
|---|---|---|
| Paper | `clip-path: polygon(...)` deckled edge + `translateY` | 520–700 ms |
| Ink | `mask-image: radial-gradient(...)` bleed | 600–800 ms |
| Film | white flash `opacity 0 → .9 → 0` + grain burst | 240–420 ms |
| Grid | scale a 1px rule lattice from 1.2 → 1 | 400–560 ms |
| Light | radial light leak `mix-blend-mode: screen` | 700–900 ms |
| Page | 3D `rotateY` on a half-page wrapper | 600–800 ms |

Always provide a `prefers-reduced-motion: reduce` path that swaps the hinge for an instant state change. The style change itself must not depend on animation.

### 5.5 Do not override semantics

Style tokens override **surfaces and texture**, not meaning. Keep `--text-primary`, `--accent-negative`, chart series order and focus rings from the deck's semantic layer. If a style's accent conflicts with an alert color, use the style accent for decoration and keep the alert color semantic.

## 6. Ready-made rotations

### 6.1 The six Vol.02 cards

| Issue | Spine | Guest | Why |
|---|---|---|---|
| 01 | `monet-waterlily` | `botanical-herbarium` | pigment bloom × pressed specimen |
| 02 | `ukiyo-e-woodblock` | `analog-film-editorial` | flat ink × 35mm grain |
| 03 | `bauhaus-geometric` | `french-cafe-screenprint` | geometry × matte silkscreen |
| 04 | `botanical-herbarium` | `scientific-engraving` | specimen × copperplate |
| 05 | `french-cafe-screenprint` | `midcentury-travel` | café silhouette × destination color |
| 06 | `analog-film-editorial` | `film-noir-title` | diary × chiaroscuro |

### 6.2 Dark-mode sequence (Vol.03 preset)

`film-noir-title` → `terminal-mainframe` → `celestial-chart` → `byzantine-mosaic`.

Rules for this sequence:

- Keep one warm accent (amber, gold) and one cool accent (cyan, lapis) across the whole sequence.
- Do not let every slide become near-black; one act may use deep indigo or lacquer red as its ground.
- Raise body text lightness, lower large-fill saturation, and avoid thin strokes below 2 px.
- Test on the actual projector: dark styles lose shadow detail before they lose text.

### 6.3 Scientific narrative

`botanical-herbarium` (field evidence) → `cartographic-survey` (spatial pattern) → `celestial-chart` (model) → `scientific-engraving` (close).

Spine: `scientific-engraving`; guests supply the field, map and sky. Keep one data-series palette from `references/color-palettes/catalog.md` across all acts.

## 7. QA checklist

- [ ] Every style id exists in `catalog.json` and every fusion partner is valid.
- [ ] Rotation schedule written before slides; no mid-argument style changes.
- [ ] At most two styles per slide, three per act, 2–6 per deck.
- [ ] One ground wins on every fused slide; guest material is named.
- [ ] `ink/base` contrast ≥ 4.5:1; `accent/base` below 3:1 used as fill only.
- [ ] Charts keep the semantic series palette across style changes.
- [ ] Every hinge has a material transition and a reduced-motion path.
- [ ] Screenshots exist for every style act at the target resolution.
- [ ] Three random slides pass the anti-template test.
- [ ] Textures and grain stay under 10% opacity; no texture costs more than the content.
- [ ] The deck still makes sense with all styles removed.

## 8. Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| "Every slide feels like a different deck" | No spine, no shared grid/type roles | Pick a spine; move variety to material and accent |
| "The style is only a color swap" | Palette used without composition/material | Add one structural rule and one material device from the style |
| "Charts are unreadable in the pretty act" | Poster style used for data | Move data to the spine; use the act for one big number |
| "The fusion looks muddy" | Two grounds or two accent hues | One ground; guest enters at 22/8 only |
| "It looks like a template" | Style applied uniformly, no content-specific device | Add one content-derived device; break the grid once |
| "Dark mode is flat" | Pure black + low-saturation everything | Use a deep chromatic ground; keep one warm light source |
| "The hinge is a crossfade" | No material transition | Choose paper/ink/film/grid/light/page and name its duration |
