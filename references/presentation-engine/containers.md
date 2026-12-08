# Containers and Layout Primitives

Two CSS libraries define the shapes and skeletons: `design-system/cards/cards.css`
(card shapes + grid structures) and `layouts/layouts.css` (composition
primitives). They are skeletons, not templates: pick the structure that matches
the information, then vary the shape.

## Card shapes

Shapes paint, content stays rectangular. `.ve-card::before` carries the fill,
border and most clips, so text and focus rings are never cut. The exceptions are
noted.

| Shape | Class / `data-shape` | Use | Constraint |
|---|---|---|---|
| Square | `.ve-card--square` / `square` | Data plates, tables, technical panels | Boundary by rule or fill, not shadow |
| Cut corner | `.ve-card--cut` / `cut-corner` | Specimens, labels, archival tags | Cut ≤ 28 px; padding ≥ cut + 12 px |
| Arch | `.ve-card--arch` / `arch` | Image window, specimen mount | Content starts below the shoulder |
| Circle window | `.ve-card--circle` / `circle-window` | One object, portrait, single number | Square aspect; content short and square-ish |
| Ticket | `.ve-card--ticket` / `ticket` | Admission, date, metadata | Padding clears both notches |
| Rule only | `.ve-card--rule` / `rule-only` | Quote, editorial lead, section head | No fill; the 2 px rule ≥ 3:1 |
| Organic | `.ve-card--organic` / `organic` | Field note, quote, soft specimen | Slow blob silhouette; keep text short |
| Hex | `.ve-card--hex` / `hex` | Map plate, technical inset, specimen crop | Clips the card box; test focus ring and text inset |
| Layered | `.ve-card--layered` / `layered` | Stack of sheets, archive, draft | Offset under-layer; no shadow |
| Type panel | `.ve-card--type` / `type-panel` | Oversized numeral/word as the container | No surface; type is the module |
| Image integrated | `.ve-card--image` / `image-integrated` | Full-bleed photo/plate as the card | `object-fit: cover`; alt text required |
| Borderless | `.ve-card--borderless` / `borderless` | Editorial block, register entry | Rule + register only; no fill |

```html
<article class="ve-card ve-card--cut" data-card data-card-kind="data"
         data-shape="cut-corner" data-span="7x3">
  …
</article>
```

The four-sided padding contract is part of the shape: a clip consumes room, so
the card pads itself on the clipped side. Do not override padding to "tighten"
a cut or ticket card; the text will collide with the cut.

## Grid structures

`cards.css` provides one 12-column base and five structures:

| Structure | Class / `data-grid` | Behavior |
|---|---|---|
| Editorial | `.ve-grid--editorial` / `editorial` | Roomy 12-column reading grid; cards choose spans |
| Bento | `.ve-grid--bento` / `bento` | Fixed row rhythm; mixed col × row spans tile as a mosaic |
| Split | `.ve-grid--split` / `split` | Asymmetric 1.35fr / 0.65fr argument; stacks on mobile |
| Rail | `.ve-grid--rail` / `rail` | One step per column; active step widens |
| Free | `.ve-grid--free` / `free` | Explicit overlapping areas for deliberate composition |

`data-span="CxR"` sets column/row spans; `.ve-span--2…6` and `.ve-span--full`
are class alternatives. A bare child occupies 1 of 12 columns. In a fixed-row
bento, no two cards may share the same span.

## Layout primitives

`layouts/layouts.css` supplies skeletons, not page designs:

| Primitive | Information shape |
|---|---|
| `.l-cover` | Title, aside, foot on one 12-column stage |
| `.l-editorial` | Roomy reading grid with a top-aligned flow |
| `.l-split`, `--wide-left`, `--wide-right` | Two-part argument with a hard seam |
| `.l-figure` | Caption / figure / footnote stack |
| `.l-statement` | One oversized claim, centered |
| `.l-center` | Single object at the optical center |
| `.l-chapter` | Chapter number against a wide field |
| `.l-grid` | Repeating equal modules (`--cols`) |
| `.l-data` | Two-up data plate with a head row |
| `.l-timeline` | Horizontal event rail |
| `.l-full` | Bleed-to-edge absolute layer |
| `.l-annotated` | Positioned annotations over a base figure |
| `.l-scroll` | Internal scroll for a long register |
| `.l-row`, `.l-stack` | Horizontal / vertical flex with deck gaps |
| `.l-aside-rule`, `.l-aside-accent` | Marginal note with a hairline / accent rule |
| `.l-band` | Full-width register with top and bottom rules |
| `.l-vertical` | Vertical writing mode for a spine label |

V3 adds the composition shapes that break the uniform grid:

| Primitive | Composition |
|---|---|
| `.l-free` | Absolute children; the canvas is the only frame |
| `.l-diagonal` | Items step down; second and third children translate on a diagonal |
| `.l-radial` | One focal element at center, satellites on an absolute orbit |
| `.l-overlap` | Children share the same 12×6 area; z-order is the argument |
| `.l-masonry` | CSS columns with uneven card heights |
| `.l-bento` | 12-column grid with `__focal` and `__secondary` spans |

Use diagonal/radial/overlap/masonry/bento once per chapter at most. They are
strong compositions; repeated on every slide they become the new template.

## Variance rules

One page with cards must satisfy all of these (the browser audit checks them):

1. **Rect uniqueness** — 0 equal width × height pairs (±1 px). A deliberate
   repeat needs `data-card-repeat="reason"`.
2. **Two grids** — ≥ 2 distinct `data-grid` values on the page.
3. **Three shapes** — ≥ 3 distinct `data-shape` values.
4. **Span or overlap** — ≥ 1 card spans more than one column/row, or
   `data-overlap` intersects another block; the computed span must equal
   `data-span`.
5. **Focal hierarchy** — 1 focal + 2–4 secondary cards; no two cards within 10%
   area.
6. **Not everything is a card** — ≥ 1 content block floats directly on the
   background (`data-floating`).
7. **One job per card** — every card has `data-card-kind` and a one-line purpose
   in the build notes; no nested `[data-card]`.
8. **Rhythm** — no three consecutive cards share the same density/structure/
   quietness; gaps include both ≤ 12 px and ≥ 40 px.

Fewer than three content cards is not a card page: use a field with
`data-floating` blocks instead of forcing a grid.

## Responsive behavior

- `editorial` becomes one column at ≤ 720 px with alternating 100 / 92 / 88%
  widths; `bento` becomes two columns, then one at ≤ 560 px with every third card
  allowed to bleed into the gutter; `split` stacks with a seam; `rail` becomes
  vertical and the active step stops widening; `free` collapses to DOM order.
- `overlap` shrinks to a 12 px offset on mobile.
- A report may not declare a mobile exception. The audit measures overflow at
  390 px; a shape that only works at desktop is a defect.
- A deck keeps the 1600×900 canvas; it does not reflow. The same variance gates
  apply at that one viewport.

## Choosing structure

| Content | Grid | Shape bias |
|---|---|---|
| One claim and evidence | `editorial` | rule-only lead + one cut plate |
| Mixed objects of different weight | `bento` | square, image-integrated, type-panel |
| Before/after argument | `split` | square plates, one rule-only aside |
| Ordered process | `rail` or `stepper` | ticket, rule-only |
| Archive / contact sheet | `masonry` or `free` | arch, layered, hex |
| Chronology | `rail` / `timeline` | ticket, square |

Vary spans and heights before adding more shapes. The floor is three shapes;
five shapes on one page is noise. Shapes must carry content (specimen → mount,
map → territory crop, number → numeral field), not decorate a uniform card.

See [`../visual-engine/card-grammar.md`](../visual-engine/card-grammar.md) §3–5
for the full gate definitions and shape recipes, and
[`../visual-engine/README.md`](../visual-engine/README.md) §4 for the contract.
