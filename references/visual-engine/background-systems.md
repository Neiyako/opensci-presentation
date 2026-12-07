# Background Systems (背景系统)

A background system is a named, reusable field the work rotates through — not a gradient per card. Implements `README.md` §2: `art-direction.md` decides palette/light/material; `card-grammar.md` consumes the tokens.

## 1. Role and load point

- Defined at color planning (STEP 3), after the Visual Style Profile and before layout.
- Role: spatial depth, chapter register, material continuity. Field owns depth; cards own foreground.
- Static CSS in first paint; never inject backgrounds from JS (flash, audit miss, offline risk).
- Applies to top-level sections: `report` chapters, `deck` slides.
- Cards never declare gradient `background-image`; surfaces use solid/single-alpha fills from `--bg-base`/`--bg-field`/`--bg-ink`.

## 2. The 2–3 systems rule

Declare exactly 2–3 ids on the root (`data-bg-systems="salt-paper,cyanotype-night,observatory-ink"`); every top-level section declares one with `data-bg-system`. Checks: declared set == rendered set; changes only at section boundaries; each declared id used at least once.

Per-slide choices produce 20 unrelated gradients — no chapter memory, no testable consistency. A deck still uses 2–3 systems; each slide inherits its chapter's system. Decide per chapter, never per slide or card.

## 3. Anatomy of a layered background

Five strata, bottom to top:

1. **Ground (70%)** — `--bg-base` → `--bg-field` broad wash; chapter register.
2. **Bloom/glow (8% area)** — one light event at an edge/corner via `--bg-glow`; never under text.
3. **Veil (22%)** — a radial/conic crossing the ground at an angle; material (archive shadow, dusk band), not a second palette.
4. **Grain** — one shared SVG `feTurbulence` tile at `--bg-grain`.
5. **Scrim** — surface between decoration and text, only where text overlaps strata 2–4.

A two-stop gradient encodes one spatial fact; a layered field encodes three — light position (bloom), material direction (veil/conic), surface proximity (grain). A single `linear-gradient(#a,#b)` is rejected even if attractive.

## 4. Three systems (copy-paste CSS)

Required tokens: `--bg-base`, `--bg-glow`, `--bg-field`, `--bg-ink`, `--bg-grain`. `--bg-scrim` and `--bg-grain-blend` are recommended extensions. Grain is one shared inline SVG; only opacity and blend mode vary. No external images.

```css
/* Shared base: positioned, isolated field + one grain tile. */
[data-bg-system]{position:relative;isolation:isolate;background-color:var(--bg-base);color:var(--bg-ink)}
[data-bg-system]::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23g)' opacity='.55'/%3E%3C/svg%3E");
  background-size:240px 240px;opacity:var(--bg-grain);mix-blend-mode:var(--bg-grain-blend,multiply)}
[data-bg-system]>*{position:relative;z-index:1}

/* 1 — Warm paper / archive field */
[data-bg-system="salt-paper"] {
  --bg-base: #f1e8d6; --bg-glow: rgba(201, 138, 46, 0.28); --bg-field: #e4d4b4;
  --bg-ink: #201d17; --bg-grain: 0.16; --bg-grain-blend: multiply;
  --bg-scrim: rgba(241, 232, 214, 0.82);
  background-image:
    radial-gradient(ellipse 52% 40% at 16% 8%, var(--bg-glow), transparent 62%),
    radial-gradient(ellipse 68% 54% at 88% 94%, rgba(15, 42, 51, 0.10), transparent 70%),
    linear-gradient(112deg, transparent 0 58%, rgba(15, 42, 51, 0.06) 58% 100%),
    linear-gradient(180deg, var(--bg-base) 0%, var(--bg-field) 100%);
}

/* 2 — Cool cyanotype / dusk mesh field */
[data-bg-system="cyanotype-night"] {
  --bg-base: #0f2a33; --bg-glow: rgba(94, 196, 216, 0.22); --bg-field: #123a47;
  --bg-ink: #e8f2f4; --bg-grain: 0.12; --bg-grain-blend: soft-light;
  --bg-scrim: rgba(15, 42, 51, 0.80);
  background-image:
    radial-gradient(ellipse 58% 46% at 82% 12%, var(--bg-glow), transparent 66%),
    radial-gradient(ellipse 72% 58% at 12% 88%, rgba(28, 38, 74, 0.55), transparent 72%),
    radial-gradient(ellipse 20% 20% at 18% 76%, rgba(201, 138, 46, 0.10), transparent 72%),
    conic-gradient(from 205deg at 62% 58%, transparent 0 68%, rgba(94, 196, 216, 0.07) 76%, transparent 84%),
    linear-gradient(168deg, var(--bg-base) 0%, var(--bg-field) 100%);
}

/* 3 — Deep observatory / ink field */
[data-bg-system="observatory-ink"] {
  --bg-base: #0b0e14; --bg-glow: rgba(201, 138, 46, 0.18); --bg-field: #131a26;
  --bg-ink: #e8dfc9; --bg-grain: 0.10; --bg-grain-blend: soft-light;
  --bg-scrim: rgba(11, 14, 20, 0.76);
  background-image:
    radial-gradient(ellipse 32% 32% at 74% 14%, var(--bg-glow), transparent 68%),
    radial-gradient(ellipse 78% 68% at 16% 94%, rgba(94, 196, 216, 0.07), transparent 74%),
    repeating-conic-gradient(from 0deg at 74% 14%, rgba(232, 223, 201, 0.05) 0deg 0.6deg, transparent 0.6deg 6deg),
    linear-gradient(200deg, var(--bg-base) 0%, var(--bg-field) 100%);
}
```

## 5. Readability

Scrim minimums: light 0.82, cyan 0.80, ink 0.76 where text overlaps strata 2–4:

```css
.bg-scrim{background:linear-gradient(90deg,var(--bg-scrim) 0 72%,transparent 100%);padding:1.5rem 2rem}
```

Contrast: body/captions/tables/labels ≥ 4.5:1; large display (≥ 32 px / 24 px bold) ≥ 3:1 — sample the rendered pixel, not the token. Decoration keep-out: text measure + 24 px, chart plots and axis labels, controls and focus rings. Bloom ≤ 8% of area, at edges/corners, never behind a paragraph.

## 6. Linkage and rotation

Two hues swap roles: cyan `#5ec4d8`, ochre `#c98a2e` — salt-paper (ochre bloom, cyan shadow), cyanotype-night (cyan bloom, ochre 8% spark), observatory-ink (ochre bloom, cyan veil). Material motif: one `feTurbulence` tile (240 px, `fractalNoise`, 3 octaves), opacity varying only.

- Report: `salt-paper` → `cyanotype-night` → `salt-paper` → `observatory-ink`.
- Deck: cover `observatory-ink` → body `salt-paper` → data chapter `cyanotype-night` → close `salt-paper`.
- Long report: alternate `salt-paper`/`cyanotype-night`; `observatory-ink` for chapter openers.

Change only at chapter boundaries. Adjacent systems need a deliberate seam (rule, bloom, field edge); a hard cut between two washes reads as a bug.

## 7. Responsive behavior

- Gradients: percentage sizes/positions (as above); never swap pixel stops per breakpoint.
- Grain: 240 px tile; at ≤ 640 px `opacity: calc(var(--bg-grain) * .8)`, capped at 0.16.
- No `filter: blur()` on viewport-sized nodes; no `background-attachment: fixed` (iOS jank); ≤ 5 layers; no animated gradients. If slow, drop the veil first — never ground or grain.

## 8. Audit hooks

- `data-bg-systems`: exactly 2–3 ids; compare with distinct `[data-bg-system]` values.
- Layer count: split `getComputedStyle(section).backgroundImage` on top-level commas (track paren depth), count layers matching `^(repeating-)?(linear|radial|conic)-gradient\(`; require ≥ 2 (`background-color` doesn't count).
- Grain: `getComputedStyle(section, '::after').backgroundImage` contains `data:image/svg+xml` and `feTurbulence`; opacity equals `--bg-grain`; identical URI across systems.
- Tokens: each system defines all five required properties with parseable values.
- Seam: at a boundary between systems, require a border, a nonzero `.bg-seam`, or a bloom pseudo-element.
- Can judge: system count, layer count, tokens, grain identity, seam presence, sampled contrast.
- Cannot judge: bloom quality, hue-thread intent, grain-as-material, scrim vs line breaks, system choice. Human gates.

## 9. Forbidden patterns

- One site-wide gradient on every section; a 2-stop linear gradient as a whole system; pure `#fff`/`#000` as the only ground; gray standing in for art direction.
- Identical or per-card unique gradients; bloom/veil under body text without a scrim; bloom > 8% of the section.
- Viewport-sized `filter: blur()` or giant `box-shadow` as glow; grain tile < 200 px or non-stitched turbulence.
- `background-attachment: fixed`; animated gradients without `prefers-reduced-motion`.
- More than 3 systems, more than 5 layers per system, external image URLs as backgrounds, or two systems meeting with no seam.

## 10. Quality checklist (10 items, PASS/FAIL)

1. Root declares 2–3 ids; DOM distinct ids equal the declared set.
2. Every `[data-bg-system]` has ≥ 2 computed gradient layers.
3. Every system defines `--bg-base/--bg-glow/--bg-field/--bg-ink/--bg-grain`.
4. Every section has the shared grain pseudo-element; values ≤ 0.18.
5. Text over decoration has a scrim; sampled body contrast ≥ 4.5:1, display ≥ 3:1.
6. Every boundary between different systems has a visible seam.
7. No forbidden pattern from §9 (grep `filter: blur`, `background-attachment: fixed`, per-card `background-image`).
8. System changes align with chapter boundaries only.
9. At 390 px: no horizontal overflow, grain ≤ 0.16, no fixed-position decoration.
10. Desktop + mobile screenshots verified in a real browser; zero external requests for backgrounds.
