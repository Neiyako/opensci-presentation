# Type System — Editorial Visual Engine

Contract: `README.md` §3. **Face** = rendered family; **role** = typographic job; **type system** = family + color + weight + tracking + surface. Rules are DOM-checkable.

## 1. The 5–15 face rule

**Counting.** One face = one family rendering visible text, counted per work. Normalize: strip quotes; `Inter Variable` = `Inter`; width/weight/optical instances are one face (Archivo `wdth 75` = Archivo); unused fallbacks and tokens do not count; Latin and CJK are separate; `KaTeX_Main` only while formulas render. Computed `font-family` reports the declared stack, not the glyph used.

**Limits.** 5–15 faces = `data-font-count`; fewer is one-voice, more a type zoo. A page may show 3–6; the work carries the total. One primary role per face, at most one adjacent (`mono`+`label`).

**Supersedes 2+2.** `skills/typography/SKILL.md` caps decks at two Latin + two CJK. The voice layer now uses 5–15 so chapters and background systems rotate voices; body reading is unchanged — one Latin reading face (Inter), one CJK family (PingFang SC or Songti SC), ≥16 px report / ≥18 px deck, ≥4.5:1, measure limits. Breadth comes only from non-body roles; record the exception.

## 2. Role table

| Role | Job | Size · weight · leading, deck / report | Forbidden |
|---|---|---|---|
| `hero-display` | cover/chapter | 108–196/56–96 · 500–700 · .86–.95 | body, data |
| `editorial-serif` | headings/quotes | 40–76/30–48 · 400–600 italic · .95–1.1 | data, long body |
| `sans` | body | 21 (min 18)/17–18 (min 16) · 400–500 · 1.5–1.65 | display |
| `mono` | data/code/metrics | labels 11–17/11–14; data 18–52/24–40 · 400–500 · 1.3–1.45 | paragraphs |
| `decorative` | motif word/folio | 64–196/32–64 · 400–700 · .85–1.0 | >8% text, headings |
| `handwritten` | annotation | 18–32/15–22 · 400 · 1.2–1.4 | body, >8 words/12 CJK |
| `condensed` | dense labels, heads | 12–76/11–40 · 400–600 · ≥.06em | body, CJK width |
| `label` | nav/captions/metadata | 10–14/11–12 · 400–500 · .08–.16em | paragraphs, caps Chinese |
| `cjk-serif` | Chinese body/headings | 18–76/16–48 · 400–600 · 1.7–1.8 | spaced body, faux bold |
| `cjk-sans` | Chinese UI/body | 18–24/16–18 · 400–500 · 1.7–1.8 | spacing, all-caps |
| `cjk-kai` | Chinese notes | 16–32/15–22 · 400 · 1.6–1.8 | body, tables |
| `math` | formulas, units | 1.0–1.15× body · KaTeX defaults | decorative, italic CJK |
| `quote` | quotations | 36–62/22–32 · 400–500 italic · 1.05–1.25/1.4–1.5 | body, >34 CJK/line |

Body face fixed before composition; `decorative` + `handwritten` + `cjk-kai` ≤8% of visible text. 中文角色名（按上表顺序）：主展示、编辑衬线、正文黑体、等宽、装饰体、手写、窄体、标签、中文宋体、中文黑体、中文楷体、数学、引文。

## 3. Worked 12-face system

| Family | Role |
|---|---|
| Fraunces | `hero-display` |
| Newsreader | `editorial-serif` |
| Source Serif 4 | `quote` |
| Inter | `sans` |
| Space Grotesk | `label` |
| Archivo | `condensed` |
| IBM Plex Mono | `mono` |
| Caveat | `handwritten` |
| Comic Neue | `decorative` |
| PingFang SC | `cjk-sans` |
| Songti SC | `cjk-serif` |
| Xiaolai | `cjk-kai` |

```css
:root {
  --face-hero: var(--font-serif-display);
  --face-editorial: var(--font-editorial);
  --face-quote: "Source Serif 4 Variable", "Songti SC", serif;
  --face-sans: var(--font-sans);
  --face-label: "Space Grotesk Variable", "PingFang SC", sans-serif;
  --face-condensed: var(--font-condensed);
  --face-mono: var(--font-mono);
  --face-hand: var(--font-hand);
  --face-deco: var(--font-comic);
  --face-cjk-serif: "Songti SC", "Source Han Serif SC", serif;
  --face-cjk-sans: "PingFang SC", "Source Han Sans SC", sans-serif;
  --face-cjk-kai: var(--font-kai);
  --face-math: var(--font-math);
}
```

Aliases (not faces): `--font-display`/`--font-serif-display` = Fraunces; `--font-editorial`/`--font-serif` = Newsreader; `--font-grotesk`/`--font-condensed` = Archivo (condensed uses `wdth 75`); `--font-label` (repo) = mono; `--font-comic` = Comic Neue; `--font-hand` = Caveat; `--font-kai` = Xiaolai (Kaiti SC fallback). Distinct faces = the 12 rows. Declare `data-font-count="12"`, `13` when KaTeX_Main renders.

## 4. Font-color systems (3–5 per work)

| id | Family | Color / surface (contrast) | Weight · tracking | Use |
|---|---|---|---|---|
| `ink-on-paper` | Newsreader + Songti SC | `#201d17` / `#f1e8d6` (13.8:1) | 400 · -.01em | serif body, pull quotes |
| `chalk-on-cyan` | Inter + PingFang SC | `#f2efe6` / `#0f2a33` (13.0:1) | 400 · .01em | dark-section body, captions |
| `ochre-annotation` | Caveat + Xiaolai | `#8a5a12` / `#f1e8d6` (4.9:1) | 400 · .02em | margin notes, arrows |
| `ivory-on-noir` | Fraunces + Songti SC | `#efe7d2` / `#14130f` (15.1:1) | 500 · -.03em | covers, chapter titles |
| `vermillion-emphasis` | IBM Plex Mono + PingFang SC | `#b23a2e` / `#f1e8d6` (4.9:1); `#14130f` only ≥24px/600 (3.1:1) | 500 · .12em, uppercase | eyebrows, warnings, key figures |

```css
[data-type-system] { font-family: var(--ts-family); color: var(--ts-color); font-weight: var(--ts-weight); letter-spacing: var(--ts-track); }
[data-type-system="ink-on-paper"] { --ts-family: var(--face-editorial); --ts-color: #201d17; --ts-weight: 400; --ts-track: -.01em; }
/* other systems follow identically; values in the table; surface feeds the contrast audit */
```

## 5. Deck vs report scale

| Step | Deck px / leading | Report px / leading |
|---|---|---|
| hero | 108–196 / .86–.95 | 56–96 / .95–1.05 |
| h1 | 64–76 / .95–1.04 | 40–48 / 1.1–1.2 |
| h2 | 44–52 / 1.02–1.1 | 30–36 / 1.2–1.3 |
| h3 | 30–36 / 1.1–1.2 | 22–26 / 1.3–1.4 |
| body | 21, min 18 / 1.5–1.65 | 17–18, min 16 / 1.55–1.65 |
| body CJK | 18–21 / 1.7–1.8 | 16–18 / 1.7–1.8 |
| quote | 36–62 / 1.05–1.25 | 22–32 / 1.4–1.5 |
| caption | 13–14 / 1.4–1.5 | 13–14 / 1.5 |

CJK body 1.7–1.8, Latin 1.5–1.65; mixed takes the larger. Measure: body `min(68ch, 34em)`, quote `min(55ch, 30em)`; Chinese headlines 12–20 characters.

## 6. CJK/Latin, numerals, math, fallback

1. **Plan separately.** Every Latin role token names its CJK partner. `lang="zh-CN"`, SC-first stacks, `line-break: strict`, `word-break: normal`, `text-spacing-trim: space-all`, `text-autospace: normal`; else ~0.25em CJK–Latin spacing. No space before full-width punctuation.
2. **Punctuation.** Full-width `，。！？：；、……——`; `「」` or `“”`, one per work; `……` not `...`; en dash ranges.
3. **No fake styling.** No Chinese body letter-spacing (≤.02em labels), no all-caps Chinese, `font-synthesis: none`, real bold/italic. Latin 500 pairs with CJK 400–500; Latin 700 with CJK 600–700.
4. **Numerals.** `tabular-nums lining-nums` for tables/axes/counters; proportional in display. Half-width digits in Chinese; non-breaking thin space before units (`25 ms`); no space before `%`.
5. **Math.** KaTeX only; 1.0–1.15× body; align derivations on `=`; units upright, variables italic; never italicize CJK.
6. **Loading/failure.** Local WOFF2, `font-display: swap`, preload display + body, metric fallbacks. With fonts blocked: body readable, no overflow, no invisible text; test the exact headline string — silent mid-word CJK fallback fails.

## 7. Anti-randomness

- Face set and role map fixed before composition; `data-font-count` declared once. Adding a face re-runs every type audit.
- Voice declared in markup, never inline; changes only at section boundaries or declared blocks.
- ≤2 weights per face per page, ≤3 per work; weight changes map to a role, not mood.
- Data uses `mono` or body `sans` with tabular numerals; never novelty/handwritten. `condensed` never sets CJK width.
- `editorial-serif` and `quote` never share a card at matching weight; two Songti-like serifs at equal weight are one voice.

Anti-patterns: one family for everything; tokens/weights/fallbacks counted as faces; Archivo condensed and grotesk as two faces; six weights per page; 9–12 px body; body in mono or handwriting; competing display faces; network-only fonts; silent CJK fallback; outlined/vertical critical text.

## 8. Audit hooks

```js
const norm = f => f.replace(/^["']|["']$/g, "").replace(/\s*Variable$/i, "").trim();
const own = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
const faces = new Set([...document.querySelectorAll("body *")]
  .filter(el => own(el) && el.getClientRects().length)
  .map(el => norm(getComputedStyle(el).fontFamily.split(",")[0])));

const want = new Set(document.documentElement.dataset.typeSystems.split(",").map(s => s.trim()));
const used = new Set([...document.querySelectorAll("[data-type-system]")]
  .filter(el => own(el) && el.getClientRects().length)
  .map(el => el.dataset.typeSystem));
```

Body sampling: `p`, `li` and sans/CJK role elements with own visible text. Computed `font-size` ≥16 report / ≥18 deck; if text matches `[一-鿿]`, `line-height / font-size` ≥1.7; contrast against the nearest ancestor background with alpha ≥.9 (or the section scrim when only a gradient shows) ≥4.5:1, using `(L1+.05)/(L2+.05)` with WCAG luminance.

Ship gate (`NOT_RUN` is never `PASS`): 5–15 families = `data-font-count`; 3–5 type-system ids, used = declared; body size, CJK leading and contrast pass; `decorative` + `handwritten` + `cjk-kai` ≤8% and never a paragraph; math 1.0–1.15× body; blocked-font render readable, no overflow or mid-word CJK fallback (screenshot).
