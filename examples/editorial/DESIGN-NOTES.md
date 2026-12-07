# 图像的证词 — Design Notes

Report build for the Editorial Visual Engine. Work id `editorial`, artifact mode `report`.
Source files: `index.html`, `report.css`, `main.ts`, `assets.manifest.json`.

## 1. Through-line

By the end the reader should believe that a scientific image is a **testimony with a grammar and a limit** — it makes some things visible and puts others outside the frame — because four plate traditions (specimen, atlas, print, landscape) and three viewing regimes (1543, 1843, 1899, the last a counter-image) each show what was gained and what was cropped away, despite the habit of reading images as transparent evidence.

Reading goal: understand (the grammar of plates) and adopt (ask for the frame before trusting the image).
Audience: design-literate readers of an OpenSci visual essay; desktop and phone.

## 2. Artifact mode

`<html data-artifact="report">` — a scroll document, CSS Grid/Flexbox, desktop and mobile both first-class. No deck scaling; no mobile exceptions.

Root declarations:

```html
<html lang="zh-CN"
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="11">
```

## 3. Visual Style Profile (manifest `styleProfile`)

| Field | Value |
|---|---|
| primaryStyle | `archival-scientific-plate` |
| secondaryStyle | `cyanotype-editorial` |
| palette | `#0f2a33`, `#f1e8d6`, `#b23a2e`, `#c98a2e`, `#1f5f8a` |
| material | paper fiber + cyanotype grain + ink rule |
| light | raking museum light |
| imageLanguage | archival plates, specimen crops, scroll fragments, one painterly closing |
| composition | asymmetric editorial register with bento and rail |
| rules | no contemporary stock photos · no 3D renders · no filters on evidence · one use per binary |

Design languages: the archival plate (spine, 70%) — mount, label, hairline, catalog meta — with the
cyanotype evening field as the hinge register (22% material, 8% ochre/cyan bloom). The eight
material nouns from the brief (specimen sheet, plate, herbarium label, engraving, hanging scroll,
cyanotype, oil paint, museum rail) decide every container: mount for the specimen, window for the
anatomy, ticket for the print, scroll niche for the landscape, disc for the Monet detail.

## 4. Background systems (3)

| id | Sections | Layers (computed) | Material | Role |
|---|---|---|---|---|
| `salt-paper` | 01 题记, 03 时间线, 04 边界 | 4 gradients | shared feTurbulence grain, multiply, 0.16 | archive register; ochre bloom top-left, cyan shadow bottom-right |
| `cyanotype-night` | hero, 05 结语 | 5 gradients | same grain, soft-light, 0.12 | dusk cyanotype register; cyan bloom top-right, ochre 8% spark |
| `observatory-ink` | 02 四种语法 | 4 gradients (incl. repeating-conic) | same grain, soft-light, 0.10 | viewing chamber; ochre bloom, cyan veil |

One hue thread (`#c98a2e` / `#5ec4d8`) and one grain tile across all three, so rotation reads as
chapters. Systems change only at section boundaries, each with a `ve-seam` (rule + 64 px accent
tick). No image is used as a CSS background; the only image layer is the shared SVG grain tile.
Text never sits on a bloom without a solid card fill (cards) or a full-field ground (floating copy).

## 5. Type roles (11 computed families)

| Family (computed first token) | Role | Job in this work |
|---|---|---|
| Fraunces | hero-display | 图像的证词 (94 px max), 02/05 chapter titles, 04 big statement, the oversized year folio in the timeline |
| Newsreader | editorial-serif | 01/03 section titles, paper-section body, hero standfirst |
| Source Serif 4 | quote | 01 statement “它是一种让自然变得可读的语法…” at 30 px |
| Inter | sans | body/UI on cyan and ink sections: 02 intro and card bodies, 05 body |
| IBM Plex Mono | mono | plate numbers, years, meta lines, work terms, folio labels — never a paragraph |
| Archivo (wdth 75) | condensed | running heads, card kickers (`A / SPECIMEN`), column labels — tracking ≥ .16 em |
| Space Grotesk | label | hero kicker `OPENSCI · VISUAL ESSAY / 001` and small Latin labels |
| Caveat | handwritten | marginalia only: `fig. 001 — the plate before the photograph`, `look, then name.`, `look again.` |
| Songti SC | cjk-serif | Chinese editorial headings and titles (01/03 via Newsreader fallback, card titles, vertical statement, timeline title, definition terms) |
| PingFang SC | cjk-sans | Chinese UI: nav links, tab names, ticket honesty copy, museum captions, credits, footer |
| Kaiti SC | cjk-kai | the short handwritten annotation 先看，再命名。 |

Role rules kept: body is 17.5 px (17 px ≤720) with 1.8 leading for CJK; no paragraph is set in mono,
decorative or handwritten; the handwritten strings are ≤ 7 words / 11 CJK characters; condensed
labels carry tracking; no synthetic bold/italic; no letter-spaced Chinese body.

CJK/Latin are planned separately: every Latin face names a CJK partner in `report.css`; the audit's
computed first tokens match the 11 declared families exactly (`data-font-count="11"`).

## 6. Font-color systems (5)

| id | Family + CJK partner | Color / surface | Weight · tracking | Use |
|---|---|---|---|---|
| `ink-on-paper` | Newsreader + Songti SC | `#201d17` / `#f1e8d6` (13.8:1) | 400 · −.01em | 01/03/04 body, specimen and print cards, definitions |
| `chalk-on-cyan` | Inter + PingFang SC | `#f2efe6` / `#0f2a33` (13.0:1) | 400 · .01em | hero standfirst, 02 cards, 05 body and credits |
| `ochre-annotation` | Caveat + Kaiti SC | `#8a5a12` / `#f1e8d6` (4.9:1) | 400 · .02em | 01 annotation block (先看，再命名。 / look, then name. / 编注) |
| `ivory-on-noir` | Fraunces + Songti SC | `#efe7d2` / `#14130f` (15.1:1) | 500 · −.03em | 02 chapter title on the observatory field |
| `vermillion-emphasis` | IBM Plex Mono + PingFang SC | `#b23a2e` / `#f1e8d6` (4.9:1) | 500 · .12em, uppercase | section numbers 01–04 and the 编注 / 史实 labels (short strings only) |

All five ids are visible; the audit recomputed `usedIds = declared` (5).

## 7. Card map (10 cards, desktop 1440×1000)

| # | id / slot | kind | shape | grid | rendered W×H | one job |
|---|---|---|---|---|---|---|
| 1 | hero art window | hero | arch | free | 400×424 | page's dominant artifact: Atkins cyanotype plate, one support line |
| 2 | honesty ticket | floating | ticket | free | 302×85 | state the demo/PD/annotation boundary as a pinned museum label; overlaps card 1 by −56 px x / top 232 |
| 3 | definition card | editorial | cut-corner | editorial | 411×384 | define specimen / plate / testimony the essay will use |
| 4 | specimen plate | image-fragment | square | bento | 741×1028 | focal evidence crop: a life flattened and archived as a sheet |
| 5 | atlas plate | image-fragment | cut-corner | bento | 525×814 | show the body opened into named layers, landscape behind |
| 6 | print plate | image-fragment | ticket | bento | 525×558 | show the observation leaving the field for a reproducible page |
| 7 | landscape scroll | image-fragment | arch | bento | 560×651 | present a viewing contract organised by path and time; carries the comparative 编注 |
| 8 | timeline detail | timeline | cut-corner | rail | 1002×410 | one selected year: what it made visible / what it hid (live tabpanel) |
| 9 | Monet circle | image-fragment | circle-window | free | 500×360 | the painterly closing that refuses measurable structure |
| 10 | credits | editorial | rule-only | free | 629×79 | sources, licensing pointer and editorial status as a quiet rule card |

Shapes: arch, ticket, cut-corner, square, circle-window, rule-only = 6.
Grids containing cards: editorial, bento, rail, free = 4 (04 is `stack` with no cards).
Span/overlap: four `data-span` declarations and `data-overlap` on the ticket.
Surfaces: light mounts (specimen, print, definition, timeline, ticket) alternate with dark plates
(atlas, landscape, Monet) and a fill-less rule card; no two cards share width × height at 1440,
1100, 720 or 390 (verified by measurement).

Shape note: the Monet `circle-window` keeps a rectangular card frame while the **media** is the
disc (the card-grammar recipe `.window{aspect-ratio:1;border-radius:50%;overflow:hidden}` beside
text); the circular silhouette belongs to the window, not to the card.

Not everything is a card: the hero copy, 01 vertical statement/statement/body, 03 footnote, all of
04 (three columns + big statement), 05 body and footer float directly on the fields.

## 8. Asset ledger (6 items, one use each)

| Slot | Asset id | File | Intrinsic | Score (rel/style/color/comp/quality → total) | Usage | Status |
|---|---|---|---|---|---|---|
| hero.art-window · hero-visual | `atkins-cyanotype` | assets/cyanotype-atkins.webp | 900×1199 | 29/24/19/14/9 → 95 | 400×340 arch window, object-position 50% 0%: algae kept, bottom label cropped | used · verified |
| regimes.specimen.plate · evidence | `ficus-herbarium` | assets/herbarium-ficus.webp | 900×1579 | 27/24/18/13/9 → 91 | 560×800 media, object-position 50% 0%: bottom colour bar (y≈1465–1579) hidden | used · verified |
| regimes.atlas.plate · evidence | `back-muscles-atlas` | assets/anatomical-plate.webp | 900×1350 | 28/23/17/14/9 → 91 | 380×570 media (2:3, the image's own ratio): full figure, no upscale | used · verified |
| regimes.print.plate · card-illustration | `capybara-engraving` | assets/natural-history-engraving.webp | 900×1223 | 27/24/18/13/9 → 91 | 240×524 media, object-position 5% 50%: left plate page, right text page excluded | used · verified |
| regimes.landscape.scroll · evidence | `zhang-yin-landscape` | assets/ink-landscape.webp | 900×600 | 26/23/18/14/9 → 90 | 210×400 media, object-position 52% 50%: scroll content only (content bbox x≈364–558), white scan margins cropped | used · verified |
| close.circle-window · transition | `monet-waterlily-detail` | assets/monet-waterlily.webp | 900×600 | 25/22/19/14/9 → 89 | 260×260 circular window, object-position 50% 50%: pond-surface detail | used · verified |

Rationale (one line each): the cyanotype is the essay's opening proof of a direct photogenic trace;
the herbarium sheet is the canonical pressed-life mount; the Wellcome back-muscle plate shows the
dissected body with a landscape behind it; the LCCN engraving is a book page, not a loose print;
the Zhang Yin hanging scroll is the non-grid viewing contract; the Monet detail ends on light rather
than structure. Every score is ≥ 80 with relevance ≥ 24; every intrinsic image is ≥ 1.5× its displayed
box; duplicate hashes = 0; no approvedReuse.

Rejected candidates: `cartographic-survey` and `celestial-chart` were reviewed and rejected as
contemporary photographs that clash with the archival plate profile.

## 9. STEP 1–9 notes

1. **Content analysis.** Subject: scientific images as grammars of visibility. Mode `report`.
   Density map: hero Q, 01 Q, 02 D (four plates), 03 S, 04 Q/D, 05 Q. Claim–evidence ledger: every
   date/attribution is used as given (1543/1843/1899; Naturalis/Wellcome/LOC/Commons); interpretation
   is labelled 编注 / 史实 in the page itself.
2. **Art direction.** Archival-scientific-plate spine + cyanotype-editorial hinge; eight documentary
   tensions (specimen vs. life, plate vs. page, grid vs. path, colour vs. cyan, evidence vs. silence);
   anti-template check: no 3-equal-rounded-cards, no centred hero, no per-card gradients.
3. **Colour planning.** 3 fields (salt paper, cyanotype night, observatory ink), 5 font-colour
   systems, ochre as the light event and vermillion as the editorial voice; 70/22/8 respected.
4. **Type planning.** 11 faces fixed before layout; body face Inter for dark sections / Newsreader
   for paper sections; CJK partners named per role; Source Serif 4, Space Grotesk and Kaiti SC have
   explicit classes so the computed first family matches the declared count.
5. **Asset planning.** Six slots, four search briefs from the plate/mount/scroll materials, scores and
   hashes recorded in the manifest; uniqueness by sha256 + sourceUrl; no reuse; crops verified in the
   browser.
6. **Layout planning.** Hero free (title left / art right / ticket overlapping the plate); 01
   editorial (vertical statement, statement + body, cut-corner definition card); 02 bento (specimen
   7, atlas 5, print 5, landscape 7; four different footprints); 03 rail (year tabs as buttons, one
   cut-corner detail card); 04 stack with no cards; 05 free (circle window right, credits offset
   left). One dominant composition per section; dense plates alternate with quiet paper.
7. **Implement.** Static CSS backgrounds, local WOFF2 via `@fontsource`, no remote URLs; TS only for
   the reading progress and the tab machine; reduced motion keeps the final state; every control has
   a visible focus ring.
8. **Visual review.** Browser audit + screenshots at 1440×1000 and 390×844; extra overflow/rect
   measurements at 1100 and 720; fixes listed in §10.
9. **Iterate.** Round 1 had one warning (five secondary cards); the Monet card was rebuilt as a
   rectangle with a circular window (area 180 000 px²) and the landscape crop was narrowed to the
   scroll. Round 2: PASS, zero findings, zero screenshot regressions.

## 10. QA evidence

Environment: macOS, Node + Vite dev server at `http://127.0.0.1:5173/examples/editorial/`;
Playwright Chromium 1.65.2 via `scripts/audit-visual.mjs`; desktop 1440×1000, mobile 390×844,
`reducedMotion: reduce`.

Commands and results (final round):

```bash
node scripts/check-assets.mjs --work examples/editorial
# => PASS (1 manifest, 6 items, 12 checks): fields, files, sha256, unique hashes/URLs/ids,
#    scores, licenses, usage, no reuse, 6 references across 3 source files

node scripts/audit-visual.mjs --url http://127.0.0.1:5173/examples/editorial/ \
  --name editorial --require-manifest examples/editorial/assets.manifest.json
# => PASS — findings: [] (audit.json)
#    faces 11 · bg-systems 3 · type-systems 5 · cards 10 · image-usages 6 · duplicates 0
#    overflow desktop 0 px · mobile 0 px · console errors 0 · heading clips 0
#    body samples 17: size failures 0, contrast failures 0, uncomputable 0
#    focal: specimen card 741×1028, 4 secondary cards, no area tie
#    manifest: 6 items / 6 used / 0 unknown / 0 unused; resolution warnings 0
```

Verdict gate: `python3 -I ~/.hippo/skills/adversarial-eval/scripts/verify_verdict.py examples/editorial/qa-verdict.json`
→ `GATE SATISFIED — PASS` (5 EXECUTED checks, 0 violations; file `examples/editorial/qa-verdict.json`).

Screenshots and contact sheets:

- `qa/visual/editorial/desktop-full.png` (1440×5901)
- `qa/visual/editorial/desktop-hero.png`, `desktop-mid.png`, `desktop-footer.png` (1440×1000)
- `qa/visual/editorial/desktop-timeline.png` (1440×896, 1899 selected)
- `qa/visual/editorial/mobile-full.png` (390×8723)
- `qa/visual/editorial/mobile-timeline.png` (390×899, 1899 selected)
- `qa/visual/editorial/contact-desktop.jpg` (three desktop captures stacked)
- `qa/visual/editorial/contact-full.jpg` (full-page overview)
- `qa/visual/editorial/contact-mobile.jpg` (top / middle / bottom)
- `qa/visual/editorial/audit.json` (verdict, findings, metrics, image ledger)

Attribution: `examples/editorial/assets/ATTRIBUTION.md`; the manifest carries the same sources, licenses and hashes.

Extra viewport gate (script): at 1440, 1100, 720 and 390 `scrollWidth == clientWidth`, zero
horizontal offenders, and zero duplicate card rects (all pairs; the audit also checks all pairs at
desktop and adjacent pairs at mobile). The landscape media is 210 px at every width; `aria-orientation`
is vertical at 1440/1100 and horizontal at 720/390. Focus: tab ring `2px solid rgb(178,58,46)`, skip
link visible on first Tab; tabs respond to click, ArrowLeft/Right, ArrowUp/Down, Home/End; clicking
1899 shows `反例 / COUNTER-IMAGE`; panel `aria-labelledby` and text update; the progress bar advances
from 0 to 100 % at the document end.

Round history (honest): Round 1 was `CONDITIONAL_PASS` with one `cards.focal` warning (5 secondary
cards at 0.25–0.7× the focal area). After the Monet/landscape/print fixes, two consecutive runs
returned `PASS` with no findings. The post-review fix pass (regime naming, standfirst, counter-image
tag, 210 px landscape, `aria-orientation`) was followed by two clean audit runs. One intermediate run
during a Vite hot-reload rebuild reported `runtime.images-loading` (a 10 s timing flake, not a layout
finding); the immediate re-run and the final run were clean, and the final `audit.json` is the clean
PASS.

## 11. Limitations

- The CJK faces are macOS system fonts (Songti SC, PingFang SC, Kaiti SC). On other platforms the
  stacks fall back to Source Han/Noto/Songti variants; the rendered families would then differ from
  the declared 11 even though the CSS token count is stable. The audit environment is macOS.
- The bento uses column spans with intrinsic row heights (no fixed 64 px row rhythm), so `data-span`
  records the intended column×row footprint rather than a computed row count; this keeps the four
  cards' heights content-driven and unequal, as the brief requires.
- The engraving and ink-landscape crops still include small scan/mount margins (the LCCN page bleeds
  around the plate; the scroll sits on its mounting silk). Object-position keeps the plate/scroll as
  the subject without CSS filters or retouching.
- With JavaScript disabled the tabpanel stays on 1543 and the progress bar stays empty; the anchor
  nav, skip link and all content remain usable. The interaction is not a gate for content access.
- The audit's global focal heuristic is a page-wide approximation; the per-section hierarchy was
  judged from the screenshots (02: specimen focal + 3 secondaries; the other sections intentionally
  have fewer cards, with their statements floating rather than boxed).
