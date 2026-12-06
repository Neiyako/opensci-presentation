# Visual Hierarchy

Hierarchy is the order in which the eye is forced to travel. It is created by differences the visual system cannot ignore — not by making everything "clean".

## 1. The six hierarchy tools

Ranked by strength in a presentation context:

1. **Scale** — a 3–6× size jump is unambiguous. Use for the single most important element.
2. **Isolation** — whitespace around an element raises its status more than bold does.
3. **Contrast** — luminance contrast first, then color temperature, then saturation.
4. **Position** — top-left and center carry weight in LTR reading; bottom-right is terminal.
5. **Density** — a sparse zone beside a dense zone becomes the focal point automatically.
6. **Motion** — the only moving element owns attention; use once per view.

Do not use all six on one element. Two or three are enough; more becomes shouting.

## 2. One focal point per slide

Before layout, name the focal element and its approximate share of visual weight:

- hero statement: 50–70%
- primary chart: 45–65%
- object/photo: 40–75%
- architecture plate: 55–80%

If two elements each claim 40%, the slide has no hierarchy. Demote one by scale, contrast, or position; or split the slide.

## 3. Reading paths

- **Z-path** — for sparse covers and posters: top-left → top-right → bottom-left → bottom-right.
- **F-path** — for text-led editorial: headline across, subhead shorter, body column.
- **Radial** — for diagrams and maps: center claim, evidence orbiting.
- **Columnar** — for dense scientific plates: panel a → b → c with labels.
- **Diagonal** — for tension/contrast: lower-left to upper-right or reverse.

Choose one path and remove elements that invite a competing path. Decorative lines that point away from the focal element are hierarchy bugs.

## 4. Contrast budgets

Per slide:

- **1 primary** element at full contrast.
- **≤2 secondary** elements at 60–75% contrast.
- **Everything else** quiet: 35–55% contrast, smaller, or desaturated.
- **1 signal color** used for the thing the audience must act on or remember.

Text contrast targets (approximate, verify with a checker):

- body on background: ≥ 7:1 for projection safety
- large display: ≥ 4.5:1
- muted captions: ≥ 4.5:1 at 18 px+, never below 3:1
- chart gridlines: 1.2–1.5:1 against plot background — visible but not competing

## 5. Type hierarchy

A four-role system is enough for most decks:

| Role | Size @1600×900 | Weight | Line-height | Tracking |
|---|---|---|---|---|
| Display | 96–180 px | 500–700 | 0.95–1.05 | -0.02em to -0.04em |
| Heading | 40–64 px | 500–600 | 1.1–1.2 | -0.01em |
| Body | 22–30 px | 400 | 1.45–1.65 | 0 |
| Label/caption | 14–18 px | 400–600 | 1.3 | 0.06–0.12em (uppercase) |

Use a modular ratio (1.25, 1.333, 1.414, 1.5, 1.618) and stay on it. Arbitrary sizes destroy rhythm.

## 6. Density rhythm

- A dense slide should be followed by a quiet one.
- No more than two dense slides in a row.
- Dense does not mean small: keep body ≥ 22 px at 1600×900; cut content instead of shrinking it.
- Quiet slides are not empty: they carry one large idea, image, or number.

## 7. Safe zones and HUD

At 1600×900:

- outer margin: 72–96 px
- content safe area: 1408×708 inside 96 px margins
- bottom 88 px reserved for progress/navigation chrome
- top 56 px reserved for chapter/breadcrumb if used
- keep critical text ≥ 64 px from any edge for projector overscan
- presenter controls are outside the scaled canvas; content must not rely on hover-only affordances

## 8. Common hierarchy failures

- Everything bold → nothing bold.
- Three equal cards → no entry point.
- Title and hero number at similar size → competing focal points.
- Low-contrast gray body on tinted background → projector washout.
- Centered body paragraphs → ragged entry edge, slower reading.
- Decorative icon row above the title → eye lands on icons first.
- Chart with all series at full saturation → no highlighted finding; mute all but one.
- Caption farther from its figure than from the next figure → grouping error.

## 9. Verification

Squint at the slide (or blur it). The element that survives is the focal point. If it is not the intended one, fix scale/contrast/isolation before adding anything. From a thumbnail, a viewer should be able to state the slide's claim in one sentence.
