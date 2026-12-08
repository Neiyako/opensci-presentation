# Background Systems

`design-system/backgrounds/backgrounds.css` is the CSS field library. The binding
contract remains
[`../visual-engine/background-systems.md`](../visual-engine/background-systems.md):
2–3 named systems per work, layered depth, one shared material, one hue thread,
and a scrim wherever text crosses decoration. This file covers the V3 spatial
systems (`mesh`, `aurora`, `noise`, `liquid`) and how to keep them honest.

## The systems

| System | Class / hook | Layers | Motion | Use |
|---|---|---|---|---|
| Warm archive paper | `.ve-bg--paper` / `[data-bg-system="salt-paper"]` | 4 gradients + grain | none | Reading surface, documents, field notes |
| Cyanotype dusk | `.ve-bg--cyan` / `[data-bg-system="cyanotype-night"]` | 5 gradients + grain | none | Cool chapter, instrument/specimen context |
| Observatory ink | `.ve-bg--ink` / `[data-bg-system="observatory-ink"]` | 4 gradients + grain | none | Dark chapter, data, night sky |
| Mesh field | `.ve-bg--mesh` | 4 radial gradients + grain | 26 s drift | Atmospheric ground behind one hero claim |
| Aurora | `.ve-bg--aurora` | conic + radial + grain | 34 s turn | A single opening or closing event |
| Noise | `.ve-bg--noise` | grain only | none | Material overlay on an existing field |
| Liquid | `.ve-bg--liquid` | 2 radials + base + SVG displacement | 18 s breathe | Product/atmosphere hero, never behind body copy |

The paper/cyan/ink systems are the default editorial palette. Mesh/aurora/liquid
are deck-stage systems; do not use them as report section grounds. Noise is not a
standalone system: it supplies material and needs a base field underneath.

## The 2–3 rule

Declare the systems once and rotate per chapter, never per slide or card:

```html
<html data-bg-systems="salt-paper,cyanotype-night,observatory-ink">
  <section data-bg-system="salt-paper">…</section>
  <section data-bg-system="cyanotype-night">…</section>
  <section data-bg-system="observatory-ink">…</section>
</html>
```

The audit compares declared ids with rendered ids, requires each declared id to
appear, and rejects 4+ systems. A deck may rotate systems between chapters; a
slide inherits its chapter's system. If a slide needs a different field, that is
a chapter boundary, not a mood change.

## Layer counting

A system needs depth, so the audit counts gradient layers, not colors:

```js
// Conceptual count: split computed backgroundImage on top-level commas,
// track paren depth, then count gradient functions.
getComputedStyle(section).backgroundImage
  .split(/,(?![^(]*\))/)
  .filter((layer) => /gradient\(/.test(layer)).length; // require >= 2
```

- `background-color` does not count.
- Grain is material, not a gradient layer; the shared 240 px `feTurbulence` tile
  is one material across all systems.
- SVG filters (`feTurbulence` + `feDisplacementMap` in `.ve-bg--liquid`) count as
  one field effect, not as a gradient.
- Keep each system ≤ 5 gradient layers. Mesh (4) and cyan (5) are at the limit;
  add another radial and you are decorating, not describing.

## Tokens and the 70/22/8 field

Each system exposes the same tokens (and aliases them to the legacy `--bg-*`
names the audit reads):

```css
.my-chapter {
  --ve-bg-base: #0d1a18;     /* 70% ground */
  --ve-bg-field: #123a47;    /* 22% material / veil */
  --ve-bg-glow: rgba(201, 138, 46, 0.45); /* ≤ 8% accent bloom */
  --ve-bg-glow-2: rgba(94, 196, 216, 0.3);
  --ve-bg-ink: #f2ead8;      /* readable ink */
  --ve-bg-grain: 0.12;       /* keep ≤ 0.18 */
  --ve-bg-scrim: rgba(13, 26, 24, 0.78);
  --ve-bg-thread: #c98a2e;   /* shared accent thread */
}
```

One bloom per field, at an edge or corner, never under prose. The ground carries
the reading; the bloom is a light event. All systems in one work share one hue
thread (here ochre) and the same grain tile, so rotation reads as chapters.

```html
<section class="ve-bg--mesh" data-bg-system="mesh-field">
  <div class="ve-bloom" style="inset-block-start:-16vh; inset-inline-end:-8vw"></div>
  <div class="ve-scrim--ink">
    <h2>The claim</h2>
    <p>Body copy sits on the scrim, never on the bloom.</p>
  </div>
</section>
```

## Readability

- Body text ≥ 4.5:1 against its actual backdrop; large display ≥ 3:1. Sample the
  rendered page, not the token values.
- Use `.ve-scrim--ink` / `.ve-scrim--paper` under text that crosses a bloom or
  veil. The scrim is a readable surface, not a decorative panel.
- Do not put text over an animated field without a scrim. When in doubt, move the
  field or the text; do not shrink the type.
- Grain opacity stays ≤ 0.18 and is reduced on small screens by the stylesheet.
- Text over a photo follows the same rule; a gradient overlay must be measured,
  not assumed.

## Reduced motion

`prefers-reduced-motion` disables the mesh drift, aurora turn and liquid breathe
animations. The static field remains. That is the correct fallback: the chapter
still has its ground and material; it just stops moving. Do not replace the
field with a blank background, and do not add a JS animation path that ignores
the preference.

## Performance

- Mesh, aurora and liquid use large blur/filter surfaces. They are expensive on
  low-end GPUs and mobile. Use at most one animated field in a deck, on a hero or
  chapter opener, and never on a slide that also runs WebGL.
- The visual-engine rules still apply: no `background-attachment: fixed`, no
  external image URLs, no second palette disguised as grain, and at most 5
  gradient layers per system.
- If a field is slow, drop the animated layer first, then the veil; never remove
  the ground or the grain (they carry the material identity).
- Print strips the base paper/cyan/ink backgrounds and grain (`@media print` sets
  `background-image: none` and hides the grain pseudo-element), so the print/PDF
  must be readable on plain white. Check it. The V3 mesh/aurora/liquid fields are
  not covered by that rule; do not use them on a slide that must print cleanly.

## Choosing the field

| Content | Field |
|---|---|
| Documents, archives, field notes | paper |
| Instruments, water, specimens | cyan |
| Data, night, space | ink |
| One hero claim that needs atmosphere | mesh |
| An opening/closing event | aurora |
| Product surface / demo stage | liquid, with a scrim |
| Texture on any field | noise overlay |

Two or three systems per work; one hue thread; one material; a seam or rule where
systems meet. See
[`../visual-engine/background-systems.md`](../visual-engine/background-systems.md)
§3 for the anatomy and §8 for the audit hooks, and
[`../visual-engine/README.md`](../visual-engine/README.md) §2 for the hard gates.
