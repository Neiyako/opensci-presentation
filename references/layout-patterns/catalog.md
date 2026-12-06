# Layout Pattern Catalog — 30 Patterns

Each pattern is a **focal structure**, not a template. Choose by evidence form (see `design-principles/anti-template.md`), then vary from the previous two slides. Implementation assumes a 1600×900 canvas with 96 px margins. Density: Q (quiet), S (standard), D (dense).

| # | Pattern | Hierarchy / visual weight | Reading path / density | Best for | Implementation | Failure mode |
|---|---|---|---|---|---|---|
| 1 | Full-Bleed Hero | Image/object 65–80%, headline 20–30%, meta <5%; one dominant field | Subject → headline → metadata; Q; 12–15% local scrim | Cover, product reveal, place intro, chapter opener | Absolute media layer; text grid-aligned over it; gradient only under text | Busy image under type; centered headline over a face; no crop logic |
| 2 | Oversized Typography | One sentence/number 120–220 px, 45–65% of weight; all else ≤5% | Line 1 → line 2 → support line; Q | Thesis, claim, quote, one statistic, close | `clamp()` display; `text-wrap: balance`; leading 0.95–1.05 | A paragraph set huge; widows; text touching edges |
| 3 | Editorial Split | Text 40–50%, evidence 50–60%; one side must dominate | Headline → body → image detail; S; 10–15% gutter | Concept + artifact, person + quote, method + photo | 12-col grid; text 1–5, media 6–12 with one bleed edge; align tops to cap height | 50/50 deadlock; image offset with no alignment |
| 4 | Asymmetric Grid | Primary 55–70%, secondary 20–30%, labels 10%; off-center mass | Large block → small blocks → labels; S–D | Research plates, feature grids, case evidence | Named grid areas; varied spans (3/4/5 cols); shared baseline | Random spans creating accidental gaps; no axis |
| 5 | Modular Grid | Equal modules, one highlighted at 20–30% | Scan order with one promoted module; D | Multi-panel figures, matrices, capability maps | 12-col grid; subgrid for panel internals; consistent gutters | Every module identical; too many modules at <14 px |
| 6 | Diagonal Composition | Diagonal axis 50–70%, counter-element 15–25% | Along diagonal → counterweight; Q–S | Transformation, growth, contrast, before/after | Rotated layer (−6° to −12°) or clip-path; body text stays horizontal | Diagonal points off-canvas; rotated paragraphs |
| 7 | Layered Composition | Foreground 40–55%, mid 25–35%, ground 15–20% | Foreground → midground → context; S–D | Spatial products, collage, annotated imagery | Three z-layers; overlap 12–40 px; shadows/opacity define depth | Layers with no separation; decoration posing as depth |
| 8 | Fullscreen Photography | Photo 85–95%, type 5–15% in a safe corner | Subject → caption → credit; Q | Fieldwork, product macro, place, material | `object-fit: cover`; art-directed crop; caption in margin | Generic stock; type over high-frequency detail; no credit |
| 9 | Data Dominant | Chart 55–75%, finding headline 15–25%, caption 5–10% | Headline → highlighted series → annotation → source; S–D | One decisive result, trend, distribution | Chart in cols 1–9; annotation rail 10–12; caption below | Chart title instead of finding; 8 series with no highlight |
| 10 | Immersive Visualization | Visualization/canvas 70–90%, minimal overlay 10–30% | Canvas overview → target → readout; Q–S | 3D model, map, network, simulation, point cloud | Full-bleed canvas; HUD in 72 px margin; controls; fallback image | Decorative 3D; dead controls; no loading/fallback |
| 11 | Timeline | Axis 60–80%, events 20–35%, labels 10%; one event highlighted | Axis direction → highlight → labels; S–D | Project history, process, roadmap, experiment sequence | 2 px rule with 8 px dots; alternating labels; 4–8 events | 20 events at 10 px; equal emphasis; meaningless dates |
| 12 | Architecture Layout | Diagram 60–85%, legend 15–25%, claim 10%; one subsystem active | Input → core → output, or layer by layer; D | Software/hardware systems, data flow, control loops | Orthogonal SVG connectors; consistent nodes; hover detail | Spaghetti arrows; unlabeled boxes; uniform emphasis |
| 13 | Comparison Layout | Two sides 40–45% each, verdict 10–20%; winner carries signal | Left → right → verdict; S–D | A/B, before/after, us/them, trade-offs | Two-column grid with center rule; shared row heights; one accent | False equivalence; different criteria; no conclusion |
| 14 | Process Layout | Steps 50–70%, active step 20%, labels 10–15% | Step 1 → n with active state; S | Pipeline, workflow, protocol, manufacturing | Flex row with connectors; shared card internals; active via color + scale | Arrows without direction; 9 tiny steps; no active state |
| 15 | Technical Deep Dive | Detail 50–70%, spec block 20–30%, labels 10–15% | Breadcrumb → detail → spec callouts; D | Subsystem, material/part, algorithm internals | Zoom crop/3D inset + callout rail; mono specs with units | No context for the zoom; crossing callouts |
| 16 | Interactive Canvas | Canvas 70–85%, controls 10–20%, instruction 5% | Affordance → manipulate → observe; Q–S | Parameter exploration, simulation, rotation, filtering | Canvas/WebGL + labeled controls; reset; keyboard alternatives; readout | Decorative interactivity; no reset; hidden affordances |
| 17 | Chapter Divider | Number/title 50–70%, one line 10–20%; ground value shift | Number → title → question; Q | Section transitions | Full-bleed field; display type; progress marker | Divider every other slide; label instead of question |
| 18 | Fullscreen Conclusion | One sentence 50–70%, evidence anchor 20–30% | Sentence → anchor → next step; Q | Closing, thesis restatement, call to action | Display type + one visual; no new evidence | Summary bullets; new information at the end |
| 19 | Annotated Image | Image 65–80%, annotations 15–25%, caption 5% | Image → numbered callouts → caption; S–D | Specimen, micrograph, screenshot, site photo | Absolute markers; leader lines; focus/hover reveals text | Floating labels; markers covering the subject |
| 20 | Quote Wall | Quote 55–70%, attribution 10–15%, context 10% | Quote → attribution → source; Q–S | Stakeholder voice, user research, epigraph | Large serif/italic; hanging punctuation; optional portrait | Three quotes at once; fake attribution; >30 words |
| 21 | Metric Band | 3–5 metrics; primary 40–50%, others 15–20% | Primary number → support → source; Q–S | Impact summary, results, scale | Flex band; tabular numerals; units below; one accent | Five equal numbers; no units/baseline; vanity metrics |
| 22 | Map Plate | Map 60–80%, legend 15–25%, claim 10%; one region active | Region → sites → legend → caption; S–D | Field sites, spatial distribution, logistics | SVG/canvas map; graticule; scale bar; north arrow; labeled sites | Decorative map; missing scale; unlabeled sites |
| 23 | Matrix / Table | Table 60–80%, one row/column 15%, finding 10% | Header → highlighted row → across; D | Specs, criteria, conditions, comparison | Semantic table; tabular numerals; right-align numbers; ≤7 cols | 20 rows at 12 px; no highlight; mixed units |
| 24 | Before–After | Two states 40–45% each, delta 10–20% | Before → after → delta; S | Intervention effect, redesign, optimization | Split frame or slider; identical crop/scale; delta annotation | Different crops/scales; no delta; implied causality |
| 25 | Exploded Callout | Object 60–80%, labels 20–30%, radial | Axis → parts in assembly order; S–D | Mechanical/structural explanation, internals | 3D/SVG layers offset on axes; leaders; hover highlights part | Overlapping parts; crossing labels; no assembly logic |
| 26 | Marginalia | Main 65–80%, margin notes 15–25% | Main → aligned notes; S–D | Methods detail, caveats, citations, commentary | 12-col: main 1–8, rail 9–12; 14–16 px notes; hairline rules | Rail too small; notes unaligned; second article |
| 27 | Stacked Evidence | Primary panel 40–55%, others 15–25% | a → b → c; D | Primary + controls, multi-metric evidence | Grid 2×2 or 1×3; shared scales; panel labels top-left | Different scales; equal emphasis; inconsistent labels |
| 28 | Question Slide | Question 50–70%, context 10–20%, cue 10% | Question → context → implied next; Q | Transition into methods/results, priming | Display type; one rule/faint diagram; no answer shown | Rhetorical question with no payoff; multiple questions |
| 29 | Diagram + Narration | Diagram 55–70%, narration 25–35%, labels 10% | Narration cue → diagram region → next cue; S–D | Mechanism, algorithm walkthrough, system behavior | Synced step list; active step highlights matching region | Narration unrelated to highlight; too many steps |
| 30 | Split-Screen Live Demo | Demo 55–70%, narrative 25–35%, controls 10% | Claim → action → observed result; S | Product demo, code run, interactive model | Iframe/canvas/video with fallback recording; reset; instruction | Demo fails with no fallback; tiny UI; no watch cue |

## Selection matrix

| Evidence form | First choice | Second choice |
|---|---|---|
| One number | Metric Band / Oversized Type | Full-Bleed Hero |
| Comparison | Comparison Layout | Before–After |
| Sequence | Timeline / Process | Diagram + Narration |
| System | Architecture Layout | Layered Composition |
| Distribution | Data Dominant | Stacked Evidence |
| Place | Map Plate | Full-Bleed Hero |
| Object | Full-Bleed Hero / Exploded Callout | Technical Deep Dive |
| Argument | Oversized Type / Quote Wall | Editorial Split |
| Exploration | Interactive Canvas | Immersive Visualization |
| Transition | Chapter Divider | Question Slide |

## Use rules

- No three consecutive slides with the same focal structure.
- Use a pattern only if its evidence form matches; never paste content into a pattern.
- A pattern may be combined with a different visual style; keep one focal structure per slide.
- If a slide needs two patterns, split it.
