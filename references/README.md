# References Index

Reference material is loaded **on demand**, not pasted into every skill. Loading all of this costs tens of thousands of tokens and dilutes the active instruction. Read the smallest file that answers the current decision, then return to the skill workflow.

## How to load

1. Start from the active skill's `references` list.
2. Load one file at a time; stop when the decision is answerable.
3. Prefer catalogs for selection, deep-dive files for execution.
4. Never load a catalog "for completeness" before the content type is known.
5. When a file conflicts with the user's explicit brief, the brief wins.

## Motion

| File | Load when | Cost |
|---|---|---|
| `motion-patterns/catalog.md` | choosing a transition/entrance; auditing repetitive animation | ~8 KB |
| `motion-patterns/choreography.md` | sequencing a slide; timing, stagger, interruption, reduced motion | ~5 KB |

## Interaction

| File | Load when | Cost |
|---|---|---|
| `interaction-patterns/catalog.md` | designing deck controls, data interaction, 3D controls; accessibility states | ~10 KB |

## Visualization

| File | Load when | Cost |
|---|---|---|
| `visualization/catalog.md` | selecting a chart type; encoding and interaction rules | ~9 KB |
| `visualization/scientific-integrity.md` | research/engineering data; claims, uncertainty, synthetic data | ~6 KB |
| `visualization/tool-selection.md` | choosing ECharts/D3/Plotly/Vega/Three/etc.; bundle/license trade-offs | ~5 KB |

## Diagrams

| File | Load when | Cost |
|---|---|---|
| `diagram-engineering/catalog.md` | architecture/data flow/control/sequence/physical/circuit/assembly/roadmap diagrams | ~10 KB |

## 3D

| File | Load when | Cost |
|---|---|---|
| `3d/catalog.md` | any WebGL/Three.js slide; asset budget, lighting, fallback, cleanup | ~8 KB |

## Frontend engineering

| File | Load when | Cost |
|---|---|---|
| `frontend-engineering/runtime-architecture.md` | building/modifying the deck runtime; lifecycle, transitions, state, presenter, print | ~9 KB |
| `frontend-engineering/performance-offline.md` | performance budgets, lazy loading, offline delivery, deployment | ~6 KB |
| `frontend-engineering/accessibility.md` | keyboard, ARIA, contrast, reduced motion, screen readers | ~6 KB |

## Assets

| File | Load when | Cost |
|---|---|---|
| `visual-assets/sources-and-licenses.md` | sourcing photos/icons/fonts/models; attribution and licensing | ~6 KB |

## QA

| File | Load when | Cost |
|---|---|---|
| `qa/rubric.md` | scoring a deck; verdict definitions; two-round review | ~8 KB |
| `qa/checklist.md` | running browser checks; Playwright snippets; evidence format | ~8 KB |

## Editorial visual engine

The engine is the binding layer for composition, type, cards and assets. Read `visual-engine/README.md` first; load the smallest sibling that answers the decision.

| File | Load when | Cost |
|---|---|---|
| `visual-engine/README.md` | any report/deck using the engine; shared attributes, manifest and audit contract | ~14 KB |
| `visual-engine/art-direction.md` | STEP 1–2: content analysis, 1–2 design languages, Visual Style Profile | ~7 KB |
| `visual-engine/background-systems.md` | planning 2–3 background systems, layered gradients, grain, scrims | ~9 KB |
| `visual-engine/type-system.md` | 5–15 typefaces, roles, 3–5 font-color systems, CJK/Latin | ~10 KB |
| `visual-engine/card-grammar.md` | card taxonomy, variance gates, grids, focal hierarchy | ~10 KB |
| `visual-engine/asset-curation.md` | manifest, uniqueness, 100-point scoring, search and audit | ~11 KB |
| `visual-engine/generation-workflow.md` | STEP 1–9, C1–C10/A1–A10 release gates, verdict policy | ~9 KB |
| `visual-engine/asset-manifest.schema.json` | validating an asset manifest or editing the checker | ~8 KB |

Scripts: `node scripts/check-assets.mjs --all` (static manifest audit) and `node scripts/audit-visual.mjs --url <url> --name <work>` (browser audit: backgrounds, faces, cards, asset hashes, mobile overflow). The browser audit writes `qa/visual/<work>/audit.json` plus screenshots.

## Presentation engine (V3 runtime)

The runtime contract for time, interaction and space. Read `presentation-engine/README.md` first; the visual-engine contract still wins for composition, this one wins for runtime behavior.

| File | Load when | Cost |
|---|---|---|
| `presentation-engine/README.md` | any deck with fragments, presenter, scenes or interactions; module map and minimal contract | ~9 KB |
| `presentation-engine/fragments.md` | defining `[data-step]`, wiring `lifecycle.step`, debugging skip/queue | ~7 KB |
| `presentation-engine/presentation.md` | fullscreen HUD, overview, black screen, presenter link, timer, print, recovery | ~8 KB |
| `presentation-engine/interactions.md` | choosing or auditing tabs, disclosure, reveal, range, compare, hotspots, lightbox, stepper, timeline | ~9 KB |
| `presentation-engine/scenes.md` | mounting a Three.js scene, content-purpose test, fallback, progress, disposal | ~8 KB |
| `presentation-engine/backgrounds.md` | mesh/aurora/noise/liquid fields, 2–3 systems, layer counting, readability | ~7 KB |
| `presentation-engine/containers.md` | card shapes (organic/hex/layered/type-panel/image/borderless) and free/diagonal/radial/overlap/masonry/bento layouts | ~8 KB |
| `presentation-engine/performance.md` | budgets, QA commands, perf/deck audit contracts, verdict reading, WebGL checklist | ~8 KB |

QA commands: `npm run qa`, `npm run perf`, `npm run audit:deck`, `node scripts/shots.mjs all`, `node scripts/interact.mjs`, `node scripts/inspect.mjs <url> <out>`. Performance and deck audit evidence lands in `qa/perf/` and `qa/deck-audit/`; see `presentation-engine/performance.md` for the rubric.

## Design-language references (companion track)

If present in this repository, load these for art direction, composition, palette, and type decisions:

- `design-principles/` — hierarchy, contrast, rhythm, density, composition theory.
- `visual-styles/` — 15 deep art-direction styles with use/avoid conditions.
- `style-atlas/` — 30 compact style recipes with 70/22/8 palettes, English prompt words, fusion pairs, a rotation playbook, generated CSS and a visual preview. Load `catalog.md` to choose, `rotation-playbook.md` to sequence, `style-atlas.css` to implement.
- `layout-patterns/` — 30 composition patterns with content fit and failure modes.
- `color-palettes/` — 20 palettes with tokens, contrast, and chart colors.
- `typography/` — multilingual stacks, pairings, display/body/data scales.

Do not duplicate their content into a skill. Link to the specific file and section.

## Conflict and freshness

- License and version facts change; verify against the official source before shipping.
- If a reference describes an API that no longer exists, fix the reference as part of the task.
- Record gaps explicitly (`NOT_RUN`, "no reference yet") rather than inventing guidance.
- This index is the source of truth for what exists; add new files here in the same change.
