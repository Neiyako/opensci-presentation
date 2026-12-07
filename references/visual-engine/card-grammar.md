# Card Grammar — Content-Shaped Modules（卡片语法）

Binding under `README.md` §4. **Page** = one deck slide (1600×900 logical) or one `<section data-bg-system>`. Desktop gates unless §8.

## 1. Principle

- A card is a field whose boundary is earned by content; content needing no edge uses `data-floating`, never `data-card`.
- One card = one job (`data-card-kind`) = one build-note sentence; no gap-filling cards. Kind follows evidence form (§2).
- Tokens keep it uniform (type, color, rule, padding); geometry varies it (kind, shape, span, density). `.panel`/`.plate`/`.frame`: one material per card; fills solid or single-alpha `--bg-*`, no per-card gradients (`background-systems.md`); no invented data, quotes or credits (README §8).

## 2. Ten card kinds

| Kind | Form (right when + must contain) | Never |
|---|---|---|
| `hero` 主视觉卡 | page's dominant claim/artifact: largest type or image, one support line, focal rank; max 1/page | second headline; peer hero; body copy |
| `floating` 悬浮卡 | lifted off the grid: offset ≥16 px or `data-overlap`, explicit z-order | borderless text (use `data-floating`); >2/page |
| `data` 数据卡 | one metric family: numeral + unit + label + source | prose; unrelated metrics |
| `editorial` 编辑卡 | the argument in words: one claim, 48–72 Latin / 26–34 CJK ch | chart payload; two claims |
| `image-fragment` 图像碎片卡 | evidence crop: `data-asset-id`, alt, credit | filler; stretch; duplicate binary |
| `timeline` 时间轴卡 | ordered events or one rail step: direction, 3–8 events, one highlighted | >8 events; fake dates |
| `quote` 引语卡 | one voice: quote, attribution, source, ≤30 words | competing quotes; invented attribution |
| `chart` 图表卡 | primary evidence viz: finding headline, units, source, one highlight, plot ≥50% | decorative chart; 8 unhighlighted series |
| `decorative` 装饰卡 | ornament with a named job; `aria-hidden` when visual-only | body text; fake evidence; excluded from focal count |
| `full-bleed` 满幅卡 | owns the viewport edge: zero side margin, one object, one text safe area | second module; >1 per two sections |

## 3. Hard gates (C5, C6, C8)

| Gate | Pass (and check) |
|---|---|
| G1 rect uniqueness | 0 equal width×height pairs (±1 px); each later duplicate carries `data-card-repeat="reason"` |
| G2 grids | ≥2 distinct `data-grid` values among containers with visible cards |
| G3 shapes | ≥3 distinct `data-shape` values |
| G4 span/overlap | ≥1 card spans >1 col/row, or `data-overlap` intersects another block; computed span equals `data-span` |
| G5 focal | 1 focal (§6) + 2–4 secondaries; no two cards within 10% area |
| G6 field content | ≥1 `[data-floating]` block without `data-card` |
| G7 one job | every card has `data-card-kind`; no nested `[data-card]` |
| G8 rhythm | no 3 consecutive same D/S/Q; each D within 2 of a Q; gaps ≤12 px and ≥40 px both present |

<3 content cards → not a card page (use field + `data-floating`).

## 4. Grid structures

`data-grid="editorial|bento|rail|split|free|stack"`. Free-flowing grids set `align-items:start` (stretched rows equalize heights and fail G1); in a fixed-row bento no two cards may share a span.

```html
<section data-grid="editorial" class="g-ed">
  <article data-card data-card-kind="hero" data-shape="rule-only" class="lead">…</article>
  <article data-card data-card-kind="data" data-shape="cut-corner">…</article>
  <article data-card data-card-kind="editorial" data-shape="ticket">…</article>
</section>
<section data-grid="bento" class="g-bento">
  <article data-card data-card-kind="data" data-span="7x4">…</article>
  <article data-card data-card-kind="chart" data-span="5x4">…</article>
</section>
<section data-grid="rail" class="g-rail">
  <article data-card data-card-kind="timeline" aria-current="step">…</article>
  <article data-card data-card-kind="timeline">…</article>
</section>
```

```css
.g-ed { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:40px 20px; align-items:start; }
.g-ed .lead { grid-column:1/9; }
.g-ed [data-card-kind="data"] { grid-column:10/13; margin-top:72px; }
.g-ed [data-card-kind="editorial"] { grid-column:3/12; }
.g-bento { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); grid-auto-rows:64px; gap:16px; }
.g-bento > [data-span="7x4"] { grid-column:span 7; grid-row:span 4; }
.g-bento > [data-span="5x4"] { grid-column:span 5; grid-row:span 4; }
.g-rail { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); align-items:start; border-top:1px solid var(--rule); }
.g-rail > [data-card] { padding:20px 18px 28px; border-left:1px solid var(--rule); }
.g-rail > [aria-current="step"] { grid-column:span 2; background:color-mix(in srgb,var(--panel) 72%,transparent); }
```

`split` = `grid-template-columns:minmax(0,1.35fr) minmax(0,.65fr)` with a hard seam; `free` = overlapping `grid-area`s, explicit `z-index`, `data-overlap`; free overlap ≤40% of the smaller card, decoration only. All grids share `[data-card]`; `stack` is the mobile fallback.

## 5. Shape recipes

Shapes paint, content stays rectangular: a positioned `::before` or the media carries clip/mask/filter; never the content box.

| Shape | Recipe | Constraint |
|---|---|---|
| `square` | `border-radius:0` | boundary by rule or fill, not shadow |
| `cut-corner` | `clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,0 100%)` on `::before`; content above it | cut ≤28 px; padding ≥cut+12 px on cut sides |
| `arch` | `border-radius:50% 50% 0 0/38% 38% 0 0; overflow:hidden` | image above 45% height; text starts ≥45% |
| `circle-window` | `.window{aspect-ratio:1;border-radius:50%;overflow:hidden}` beside text | text outside the disc; img alt or aria-hidden |
| `ticket` | 14 px `border-radius:50%` discs in `background:var(--bg)` at 50% height | padding-inline ≥28 px; solid field behind |
| `torn-edge` | `filter:url(#torn-edge)` on `::before`; SVG `feTurbulence` (fractalNoise 0.05 0.12) + `feDisplacementMap` (scale 9) | content padding ≥24 px; ≤1/section |
| `rule-only` | `border-top:2px solid var(--accent)`; no fill | 2 px rule ≥3:1; no fill |

## 6. Focal hierarchy and reading path

- One focal: largest area; within 10% of a second card = ambiguous = fail. It holds the largest card type (≥1.8× median heading) and the only instance of its field (accent or image).
- Focal is DOM #1 (or #2 after a kicker/`data-floating` line), top edge in the upper 40%; isolation ≥1.5× median gap on two sides or one page edge.
- Secondaries 2–4 at 0.25–0.7× focal area. Exit through the bottom 15% on a quiet cue (caption, question, source, next marker), never decoration. DOM order = reading order (±1 top-edge reversal). Blur test: grayscale 8 px → one dominant mass.

## 7. Density and whitespace

- Q = 1 unit + ≥50% whitespace; S = 2–3; D = ≥4 or a chart/table with annotations. Unit = headline, metric family, paragraph, figure, table, quote, image+caption.
- No 3 same in a row; every D within 2 cards of a Q; ≥4 cards → ≥1 Q; >40% D → cut.
- Gaps 8/16/24/40/64: each page needs ≥1 intimate gap ≤12 px (related pair) and ≥1 breath gap ≥40 px; quiet cards keep ≥1.5× median gap on two sides. One off-axis shift (24–72 px) per page; empty space with no job = cut or merge.

## 8. Responsive (report; audited at 390 px)

`deck` scales, never reflows. At ≤720/390: editorial → one column, alternating 100/92/88% widths; bento → 2 col ≤720, 1 col ≤560, every 3rd card breaks out 100vw; rail → vertical rail (active step grows by padding); split → stacked seam; free → overlap 8–24 px over decoration.

| Gate at 390 px | Status |
|---|---|
| G1 w×h | **Replaced**: no adjacent cards share a rect ±1; ≥2 distinct widths (100vw breakout / 100% / 92%) |
| G2 grids | **Suspended**: reflow; `data-grid` stays in markup |
| G3 shapes | **Retained** |
| G4 span/overlap | **Retained**: ≥1 breakout (`margin-inline:calc(50% - 50vw)`) or ≥8 px overlap over decoration |
| G5 focal | **Retained**, focal ≥1.4× second |
| G6–G8 | **Retained** |
| M1–M4 | 0 horizontal overflow (`scrollWidth ≤ clientWidth+1`); 0 clipped text; targets ≥44×44; full-bleed persists; no card hidden |

## 9. Audit hooks

| Hook | On | Check |
|---|---|---|
| `data-card`, `data-card-kind` | every card | rects (G1/G5); ten-kind vocabulary (G7) |
| `data-shape` | every card | seven slugs; G3 + constraints |
| `data-grid` | container | six values; G2 |
| `data-span`, `data-overlap` | spanning/overlapping card | `CxR` = computed span; rect intersection (G4) |
| `data-card-repeat` | repeat exception | exempts a documented G1 group; reason required |
| `data-density` | every card | `D`/`S`/`Q`; G8 (extension; sync README) |
| `data-floating` | non-card block | G6; never with `data-card` |
| `data-asset-id` | img/background element | manifest link; `asset-curation.md` |

Rect check: group visible `[data-card]` rects by rounded `WxH`; any group >1 without `data-card-repeat` fails. Run at desktop and 390×844.

## 10. Anti-patterns and checklist

Anti-patterns: title + three equal rounded cards, repeated (auto-FAIL); all-1x1 "bento"; stretched rows equalizing heights; image on every card; nested cards; text clipped by a shape; one rectangle+ratio for every image; full-bleed every section; overlap over text/controls; mobile as identical stacked rectangles.

Checklist: kind + job per card · 1 focal + 2–4 secondaries, no tie · 0 duplicate rects (or documented) · ≥2 grids, ≥3 shapes, ≥1 span/overlap, ≥1 `data-floating` · no nested or gap-filler cards · density + gap rhythm · shape constraints, 0 clipped text · entry/exit path · 390 px gates · images unique/credited · screenshots at desktop + 390 px; `NOT_RUN` ≠ `PASS`.
