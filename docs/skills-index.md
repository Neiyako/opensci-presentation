# Skills Index

OpenSci Presentation ships one main skill and 22 sub-skills. The main skill routes; sub-skills answer one question each. All are plain Markdown with YAML frontmatter, compatible with Claude Agent Skills and similar hosts.

## Main

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 00 | `opensci-presentation` | Any presentation task | Routing, hard rules, definition of done |

## Direction and content

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 01 | `presentation-director` | Starting or rescuing a whole deck | Plan, claim chain, phase sequencing, release gate |
| 02 | `content-analysis` | Source material exists, no structure yet | Claim graph, evidence ledger, cuts |
| 03 | `storytelling` | Evidence exists, narrative does not | Arc, slide beats, pacing, opening and close |
| 04 | `art-direction` | The story is fixed, the look is not | Concept, type voices, color fields, shape language, anti-template test |
| 05 | `design-language` | The look exists, consistency does not | Token layers, composition grammar, cross-slide audit |

## Style system

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 21 | `style-atlas` | A named style, a style library, or different looks across chapters | Spine/act selection, 70/22/8 fusion, rotation schedule, `data-style` hooks |

## Visual craft

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 06 | `typography` | Choosing or auditing type | Multilingual stacks, scale, measure, fallback QA |
| 07 | `color-design` | Choosing or auditing color | Semantic palette, contrast and color-vision checks |
| 08 | `layout-engine` | Composing or fixing a slide | Composition, focal point, density, edge checks |
| 09 | `scientific-visualization` | Data must be shown truthfully | Chart choice, statistics, multi-panel figures, sources |
| 10 | `diagram-engineering` | Structure or process must be shown | Architecture, flow, control loop, assembly, timeline |
| 11 | `three-dimensional` | Space or assembly must be understood | 3D scene, camera, labels, performance, fallback |
| 12 | `infographic-design` | One claim needs an explanatory graphic | Big numbers, annotated diagrams, comparison panels |
| 13 | `visual-assets` | The deck needs images, icons or textures | Sourced, licensed, optimized, offline assets |

## Motion and interaction

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 14 | `motion-design` | Static hierarchy works, change needs expression | Transition family, reveal grammar, reduced-motion path |
| 15 | `interaction-design` | The audience should explore | Pattern, states, keyboard access, fallback |

## Delivery

| # | Skill | Use when | Produces |
| --- | --- | --- | --- |
| 16 | `presentation-navigation` | Designing the live talk | Keys, overview, notes, timer, presenter, recovery |
| 17 | `frontend-engineering` | Building or debugging the runtime | Fixed canvas, lifecycle, disposal, offline build, budgets |
| 18 | `accessibility` | Before delivery, or after adding interaction | Keyboard, focus, semantics, contrast, reduced motion |
| 19 | `visual-qa` | Before claiming done | Screenshots, overflow/occlusion, console/network, verdict |
| 20 | `deployment-delivery` | Running outside the dev machine | Static build, offline serving, single-file fallback, PDF, day-of checklist |
| 22 | `pptx-export` | A `.pptx` is a hard deliverable | Design-first handoff, native text/shapes/images/charts, fidelity report, visual QA |

## Reference library

Skills load these on demand; they are not all read at once.

| Path | Contents |
| --- | --- |
| `references/visual-styles/` | 15 style families with palettes, type, materials and motion |
| `references/style-atlas/` | 30 compact style recipes (70/22/8 palettes, prompt words, fusion pairs), rotation playbook, generated CSS, visual preview and 30 openly licensed (PD/CC) reference images |
| `references/layout-patterns/` | 30 layout patterns + composition rules |
| `references/color-palettes/` | 20 palettes with tonal scales and data-series colors |
| `references/typography/` | 15 multilingual pairings + CJK typesetting |
| `references/motion-patterns/` | 25 motion patterns + choreography |
| `references/interaction-patterns/` | 25 interaction patterns |
| `references/visualization/` | 20 chart cases, tool selection, scientific integrity |
| `references/diagram-engineering/` | 12 diagram structures |
| `references/3d/` | 10 3D scene patterns, budgets, fallbacks |
| `references/design-principles/` | Narrative, hierarchy, rhythm, anti-template |
| `references/qa/` | 100-point rubric and delivery checklist |
| `references/frontend-engineering/` | Runtime architecture, performance/offline, accessibility |
| `references/visual-assets/` | Sources, licenses, attribution |
| `references/visual-engine/` | Editorial visual engine contract: artifact modes, background/type systems, card grammar, asset curation, audit hooks |
| `references/presentation-engine/` | V3 runtime contract: fragments/steps, presenter, interactions, Three.js scenes, V3 backgrounds/containers, performance budgets and audit verdicts |
| `references/pptx-export/` | Annotation/chart-spec formats, CSS-to-PPTX mapping, report schema, font policy, visual QA and troubleshooting |

Eight skills encode the visual engine: `presentation-director` (mode choice and release gate), `art-direction` (Visual Style Profile), `design-language` (background and type systems), `typography` (5–15 roles and font-color systems), `style-atlas` (style families and rotation), `layout-engine` (card grammar and variance), `visual-assets` (manifest, scoring, uniqueness) and `visual-qa` (audits and browser evidence).

The V3 presentation runtime maps onto these skills:

| Module | Skill | Reference |
| --- | --- | --- |
| `deck.ts` stage, navigation, print | `presentation-director`, `presentation-navigation` | `presentation-engine/presentation.md` |
| `steps.ts` fragments, skip, `lifecycle.step` | `motion-design` | `presentation-engine/fragments.md` |
| `presenter.ts` second-window protocol | `presentation-navigation` | `presentation-engine/presentation.md` |
| `interact.ts` components and states | `interaction-design`, `accessibility` | `presentation-engine/interactions.md` |
| `scenes.ts` / `three.ts` WebGL | `three-dimensional` | `presentation-engine/scenes.md` |
| backgrounds, containers, layouts | `design-language`, `layout-engine` | `presentation-engine/backgrounds.md`, `containers.md` |
| `qa.mjs`, `perf-audit`, `deck-audit` | `frontend-engineering`, `visual-qa` | `presentation-engine/performance.md` |

## Routing examples

| Request | Route |
| --- | --- |
| “把这篇论文做成 10 分钟报告” | director → content-analysis → storytelling → art-direction → … |
| “把这份调研做成可滚动的网页报告，手机上也要能读” | presentation-director (report mode) → art-direction → design-language → typography/layout-engine → visual-assets (manifest) → visual-qa (audit:assets / audit:visual) |
| “这页太空了” | layout-engine → color-design (field) → visual-assets if needed |
| “图表看着不诚实” | scientific-visualization (integrity) → layout-engine |
| “加一个能点的图谱” | interaction-design → image/diagram engineering → accessibility → visual-qa |
| “按步骤讲，别一上来全亮” | motion-design (`presentation-engine/fragments.md`) → layout-engine → visual-qa |
| “现场双屏：备注、计时、黑屏” | presentation-navigation (`presentation-engine/presentation.md`) → accessibility |
| “这个 3D 场景到底证明了什么” | three-dimensional (`presentation-engine/scenes.md`) → scientific-visualization |
| “交互能不能只用键盘” | accessibility (`presentation-engine/interactions.md`) → visual-qa |
| “WebGL 会不会卡” | frontend-engineering (`presentation-engine/performance.md`) → visual-qa |
| “答辩现场没网” | deployment-delivery → frontend-engineering (offline) → visual-qa |
| “客户只收可编辑 PPT” | pptx-export (design-first, native rebuild) → visual-qa |
| “这套 deck 一股 AI 味” | art-direction (anti-template) → typography/color → design-language |
| “每一章换一种风格，但整体要统一” | style-atlas (spine + act + hinge) → design-language (tokens) → art-direction (anti-template) |
