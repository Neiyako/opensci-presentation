# Art Direction — STEP 1–2 (内容分析与视觉方向)

Scope: STEP 1 content analysis and STEP 2 art direction for the Editorial Visual Engine; `README.md` here is the binding contract. Method comes from `skills/art-direction/SKILL.md` (world materials, tensions, anti-template test); `skills/style-atlas/SKILL.md` supplies the 30 recipes. Where their output format or style-count limits conflict, this file wins; record the exception.

A direction is executable rules a reviewer can falsify, not a mood board.

## STEP 1 — Content analysis (内容分析)

Inputs: brief, sources, audience, setting, constraints, assets. All outputs below exist in build notes before STEP 2.

| Output | Form | Acceptance |
|---|---|---|
| Subject | one line: field + object + stance | A stranger could repeat it |
| Artifact mode | `deck` or `report` | Declared on `<html data-artifact="…">`; a phone-first brief must use `report` |
| Through-line | "By the end the audience should believe [claim], because [evidence], despite [risk]." | One sentence; claim declarative |
| Density map | per page: quiet / standard / dense | ≥3 densities; no 3 consecutive pages equal |
| Hierarchy | 1 primary claim, ≤3 secondary | Primary claim visible on the opening page |
| Reading goal | what changes in the audience's head (understand / approve / adopt / cite) | Named in one line |
| Claim–evidence ledger | claim / evidence / source / status / pages | Every claim statused; 0 unlabelled |
| Material inventory | ≥8 concrete nouns from the content's world (instruments, specimens, places, documents, rituals) | Nouns one could photograph; no adjectives |

Status is exactly `measured / simulated / designed / assumed / missing`. A `missing` claim is labelled a design target or cut. No fabricated number, quote, citation or asset leaves STEP 1. The inventory is the only source for design-language choice; density, hierarchy and reading goal feed STEP 6.

## STEP 2 — Art direction (视觉方向)

### 2.1 Design language from materials, not mood words

1. Shortlist 3–5 atlas ids (`references/style-atlas/catalog.json`) whose material, composition and `best_for` match the inventory.
2. Score each: material fit, palette contrast on the target display, offline type availability, survival on dense pages, data honesty.
3. Commit one **primary** design language and at most one **secondary** at chapter hinges — an atlas recipe or a documented fusion (spine 70% / guest 22% material / 8% motif).

Limits: 1–2 design languages per work; ≤2 styles on one slide; one 8% accent motif; 70/22/8. `style-atlas` permits 2–6 recipes per deck; the engine narrows that to 1–2. A brief demanding more is a recorded exception with a rotation schedule written before layout.

A mood word ("premium", "modern", "高级", "科技感") is not evidence. Every choice cites an inventory material: "soil cores → `field-notebook` as spine; instrument plates → `scientific-engraving` as hinge guest."

### 2.2 Tensions (5–7)

Write 5–7 pairs; each maps to at least one executable rule (color, type, shape, texture, motion); a pair without a rule is cut.

| Tension | Visible rule |
|---|---|
| precise × hand-made | measured grid + one handwritten annotation per act |
| institutional × intimate | paper ground + marginalia; no drop shadows |
| dense × breathing | a dense plate faces a quiet page holding one object |
| analog × computational | grain overlay; charts keep crisp vector edges |
| public × confidential | redaction bars as a shape motif, never as texture |
| archived × live | aged plates beside one live data component |

### 2.3 Visual Style Profile (视觉风格档案)

One object, frozen before layout, copied verbatim into `assets.manifest.json → styleProfile`:

```json
{ "primaryStyle": "", "secondaryStyle": "", "palette": ["#", "#", "#"], "material": "", "light": "",
  "imageLanguage": "", "composition": "", "rules": ["", "", ""] }
```

Fields: committed languages; 3–5 surface hexes; texture family; imagery light logic; allowed image kinds; composition stance; 3–8 falsifiable bans ("no stock people", "no 3D renders"). `asset-curation.md` scores every candidate against this object.

### 2.4 Plans before layout — all five, none optional

| Plan | Content | Bound | Executed by |
|---|---|---|---|
| Background systems | 2–3 ids with base/glow/field/ink tokens; one hue thread; one material; section map; boundaries | exactly 2–3 | `background-systems.md` |
| Type roles | 5–15 families, one primary role each from the README role table; body face fixed first; Latin and CJK decided separately | 5–15 | `type-system.md` |
| Font-color systems | 3–5 named family + color + weight + tracking + surface combinations (`ink-on-paper`, `chalk-on-cyan`, …) | 3–5 | `type-system.md` |
| Card/grid plan | per page: card kinds, ≥2 grids, ≥3 shapes, focal + 2–4 secondary, one floating block, density mode, reading path | `card-grammar.md` | `layout-engine` |
| Asset plan | slots by role per `asset-curation.md`; count target; per-slot brief: subject + object + style + trait | 3–6 / 8–15 / 12–25 by length | `asset-curation.md` |

Acceptance: all five plans exist before layout CSS; counts inside bounds; every entry traces to a ledger row or material; no "decide per page".

### 2.5 Anti-template test

Remove logo and title; show three random pages to a stranger — they must name the subject, field and stance.

Automatic FAIL: purple-blue gradient ground; default glassmorphism; uniform bento grid on every page; three equal rounded cards as default structure; one font at three sizes; white-card pages; an icon beside every heading; identical fade-up on every element; generic 3D blobs; stock people pointing at screens.

On FAIL, return to STEP 1 materials — not to a new palette. If one recolor attempt still reads templated, redesign the composition (`generation-workflow.md` §7).

### 2.6 Output block (handoff)

```text
MODE: deck | report
SUBJECT: …
THROUGH-LINE: …
LEDGER: N measured / N simulated / N designed / N assumed / N missing
MATERIALS: …
DESIGN LANGUAGES: primary (atlas id) + secondary (atlas id) + accent motif
TENSIONS: 5–7 pairs, each with its rule
STYLE PROFILE: {primaryStyle, secondaryStyle, palette, material, light, imageLanguage, composition, rules}
BACKGROUND SYSTEMS: ids + tokens + section map
TYPE ROLES: N families (5–15) + body face + CJK decision
FONT-COLOR SYSTEMS: 3–5 ids
CARD/GRID PLAN: per-page summary + grids + shapes + focal + floating blocks
ASSET PLAN: slots, roles, count target, search briefs
ANTI-TEMPLATE: PASS | FAIL + reason
```

Handoff: `design-language` ← Profile + tokens; `typography` ← type-role and font-color tables; `layout-engine` ← card/grid plan and density map; `visual-assets` ← asset plan and search briefs; `style-atlas` ← ids + rotation schedule if a secondary language exists. Do not re-litigate direction per page.
