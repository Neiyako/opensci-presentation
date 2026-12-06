# Diagram Engineering Catalog — 12 Diagram Types

A diagram is a claim about structure. Choose the type from the relationship being explained, then choose layout, then styling. Never start from a template and pour content in.

## Shared rules

- One diagram, one question. If the diagram answers three questions, split it.
- ≤ 40 nodes and ≤ 60 edges for presentation; above that, aggregate or use progressive disclosure.
- Edges carry meaning: label data/control flow, or use a legend. Unlabeled arrows are decoration.
- Node size/color must encode something or be neutral. Random color is noise.
- Every diagram needs a reading direction (left→right, top→bottom, loop) and a legend.
- Compute layout once; animate appearance, not layout. Pause force simulations before presenting.
- Provide a text/table alternative for screen readers and a "simplify" state for projection.
- Test at 1280×720: if labels are unreadable, reduce nodes or split.

---

## 1. System Architecture

- **Question**: what are the components and how do they connect?
- **Layout**: layered/tiered (client → service → data); group by responsibility with labeled containers; left→right or top→bottom.
- **Nodes**: name + role + one key interface. Use consistent shapes (service = rectangle, datastore = cylinder, actor = circle).
- **Edges**: solid = synchronous request, dashed = async/event; label protocol if it matters.
- **Crossings**: order nodes to minimize; route orthogonal edges; never draw an edge through a node.
- **Reveal**: layers first, then nodes within layer, then edges, then labels; 250/50/400/150 ms.
- **Interaction**: hover highlights connected subgraph; click opens responsibility/interface details.
- **A11y**: SVG with `role="img"` + `aria-label`, or a DOM node list; detail panel keyboard accessible.
- **Tools**: Mermaid for draft; custom SVG/D3 for presentation; Graphviz for auto-layout.
- **Failure**: hairball, unlabeled arrows, 12 colors, detail panel covering the diagram.
- **Check**: a reader can trace one request end-to-end.

## 2. Data Flow

- **Question**: where does data come from, how is it transformed, where does it go?
- **Layout**: horizontal pipeline; stages as columns; branches fan out; feedback loops below.
- **Nodes**: source, transform, store, consumer; annotate schema/format and volume.
- **Edges**: direction + payload label; distinguish batch/stream with style, not just color.
- **Crossings**: keep the main path on one horizontal band; route exceptions around it.
- **Reveal**: follow one record through the path, then add branches.
- **Interaction**: select a stage to show input/output schema; play a sample record.
- **A11y**: order matches DOM/tab order; stage descriptions available as text.
- **Tools**: SVG/D3; Mermaid flowchart for drafts.
- **Failure**: mixing data flow with control flow; labeling every edge with a paragraph.
- **Check**: one sample record can be traced from source to sink.

## 3. Control Loop

- **Question**: how does a system sense, decide, and act?
- **Layout**: closed loop (sensor → controller → actuator → plant → sensor); place the physical plant at the bottom, computation at the top.
- **Nodes**: function + signal type; show setpoint and error where relevant.
- **Edges**: directed, labeled with signal; feedback edge visually distinct.
- **Crossings**: feedback returns on the outside of the loop; avoid edges through the center.
- **Reveal**: draw the loop clockwise, then highlight the feedback path; 400 ms per segment.
- **Interaction**: hover a node shows gain/rate/units; optional time-response chart beside the loop.
- **A11y**: describe the loop as an ordered list; signal labels are text.
- **Tools**: custom SVG; D3 for animated dash flow.
- **Failure**: open loop presented as closed; missing sensor/actuator; arrows both ways with no explanation.
- **Check**: every loop edge has a signal and direction.

## 4. Algorithm Flow

- **Question**: what are the steps, decisions, and termination conditions?
- **Layout**: top→bottom flowchart; decision diamonds; loop-back edges on one side.
- **Nodes**: verb-led step labels; keep ≤ 12 steps on one slide; collapse subroutines.
- **Edges**: label yes/no; ensure every branch terminates or loops explicitly.
- **Crossings**: align loop-backs in a dedicated column; don't cross the main spine.
- **Reveal**: step-by-step with a current-step highlight; 300 ms per step.
- **Interaction**: step controls; optional input values to show branch taken.
- **A11y**: ordered list + branch descriptions; current step announced.
- **Tools**: Mermaid flowchart for draft; SVG for presentation; Graphviz for complex.
- **Failure**: missing termination; decision nodes with unlabeled exits; pseudo-code in a diagram.
- **Check**: dry-run one input through the flow.

## 5. Network Topology

- **Question**: what talks to what, and through which path?
- **Layout**: physical/logical hierarchy; edge devices at the perimeter, gateways/core in the center; group by subnet/zone.
- **Nodes**: device type + address/role; use icons sparingly and label them.
- **Edges**: link type (wired/wireless), bandwidth, direction; redundant links dashed.
- **Crossings**: use radial or layered layouts; avoid complete-mesh drawings.
- **Reveal**: draw zones, then backbone, then edge devices, then active path.
- **Interaction**: hover highlights a path; click shows link metrics; toggle physical/logical.
- **A11y**: table of links (source, target, type, status).
- **Tools**: D3/SVG; Graphviz for layout; Mermaid for simple.
- **Failure**: every device at equal visual weight; unlabeled wireless links; no failure-domain grouping.
- **Check**: a failure path can be traced and redundant links are visible.

## 6. Sequence / Timing Diagram

- **Question**: in what order do messages occur, and how long do they take?
- **Layout**: actors across the top; time flows downward; lifelines vertical; messages horizontal.
- **Nodes**: actor boxes; activation bars for processing; notes for constraints.
- **Edges**: solid = request, dashed = response; label message + timing.
- **Crossings**: order messages by time; avoid diagonal crossings; keep latency annotations aligned.
- **Reveal**: top→bottom, one message at a time; 200 ms per message.
- **Interaction**: scrub time; hover a message shows payload; highlight one actor's path.
- **A11y**: ordered list of messages with timestamps; diagram summary.
- **Tools**: Mermaid sequence diagram for draft; SVG for presentation.
- **Failure**: time axis compressed unevenly; missing responses; actors change order mid-diagram.
- **Check**: every request has a response or an explicit timeout.

## 7. Physical Principle

- **Question**: what physical mechanism produces the observed effect?
- **Layout**: cause→mechanism→effect; use a schematic cross-section or free-body style; annotate forces/fields/flows.
- **Nodes**: physical objects, not software boxes; arrows for forces/heat/light/fluid.
- **Edges**: vector arrows with magnitude/labels; use color + width, not color alone.
- **Crossings**: separate force types into layers; avoid arrow overlap at joints.
- **Reveal**: object first, then forces, then resulting motion/effect; 300 ms per layer.
- **Interaction**: toggle force layers; slider changes a parameter and updates vectors.
- **A11y**: describe mechanism in text; provide a static annotated figure.
- **Tools**: SVG/Canvas; Three.js if 3D geometry is essential.
- **Failure**: decorative arrows with no magnitude; physically wrong direction; mixing scales.
- **Check**: a domain expert confirms the mechanism and vector directions.

## 8. Circuit / Signal Chain

- **Question**: how does a signal move through electronics?
- **Layout**: left→right signal chain; power rails at top/bottom; grounds consistent.
- **Nodes**: standard symbols; reference designators; key values (R, C, gain).
- **Edges**: wires orthogonal; junctions dotted; label nets where needed.
- **Crossings**: minimize; use net labels instead of long crossings.
- **Reveal**: power → input → processing blocks → output; 250 ms per block.
- **Interaction**: hover a block shows transfer function/part; toggle ideal/non-ideal.
- **A11y**: block-level description + net list; symbols have labels.
- **Tools**: SVG (hand-authored for presentation); KiCad export for accuracy; not Mermaid.
- **Failure**: non-standard symbols; missing ground; decorative circuit that is electrically meaningless.
- **Check**: an engineer can identify every block and net.

## 9. Mechanical Assembly

- **Question**: how do parts compose, move, and transmit force?
- **Layout**: exploded isometric or orthographic views; consistent axis; parts ordered along assembly direction.
- **Nodes**: parts with names and quantities; fasteners grouped; motion arrows for DOF.
- **Edges**: leader lines, not arbitrary arrows; assembly order numbered.
- **Crossings**: leader lines must not cross; place labels in margins.
- **Reveal**: assemble in order; highlight the current part; 600 ms per state.
- **Interaction**: explode slider; hover part highlights + name; toggle motion.
- **A11y**: parts list table with function; static assembled view.
- **Tools**: Three.js with GLTF; SVG for simplified 2D section.
- **Failure**: exploded view with no assembly order; inconsistent perspective; unlabeled fasteners.
- **Check**: assembly order is physically possible; no parts intersect when assembled.

## 10. Org / Responsibility Chart

- **Question**: who owns what, and how does work flow?
- **Layout**: hierarchy top→bottom; solid = reporting, dashed = collaboration; group by function.
- **Nodes**: role/team + responsibility, not names unless relevant.
- **Edges**: minimize; avoid matrix reporting unless explained.
- **Crossings**: align levels; don't route lines through boxes.
- **Reveal**: levels, then collaborations; 200 ms per level.
- **Interaction**: hover highlights a team's interfaces; click shows scope.
- **A11y**: nested list structure; roles announced.
- **Tools**: SVG/D3; Mermaid for drafts.
- **Failure**: org chart used to imply process; too many dotted lines; photos as nodes.
- **Check**: every box has an owner and a responsibility.

## 11. Causal Chain

- **Question**: why did the outcome happen?
- **Layout**: left→right causal chain; parallel causes stacked; feedback loops drawn explicitly.
- **Nodes**: event/condition with evidence tag; distinguish established vs hypothesized.
- **Edges**: +/− signs for effect direction; label mechanism; dashed for uncertain links.
- **Crossings**: keep the main chain on one band; put confounders below.
- **Reveal**: evidence first, then links, then the conclusion; avoid implying certainty early.
- **Interaction**: hover an edge shows evidence/source; toggle hypothesized links.
- **A11y**: ordered narrative + link list; uncertainty is text, not only dashed.
- **Tools**: SVG/D3; Graphviz for complex DAGs.
- **Failure**: correlation presented as causation; missing confounders; arrows with no mechanism.
- **Check**: every causal edge has evidence or is labeled hypothesized.

## 12. Roadmap / Timeline

- **Question**: what happens when, and what depends on what?
- **Layout**: horizontal time axis; workstreams as lanes; milestones as markers; dependencies as arrows.
- **Nodes**: milestone + date + owner; status encoded by shape/label, not color alone.
- **Edges**: dependency arrows between milestones; avoid crossing lanes unnecessarily.
- **Crossings**: order lanes to reduce crossings; route dependencies around labels.
- **Reveal**: axis → lanes → milestones → dependencies; 200 ms per layer.
- **Interaction**: hover milestone shows deliverables; filter by workstream; today marker.
- **A11y**: chronological table with dates/status/dependencies.
- **Tools**: SVG/D3; CSS grid for a simple editorial timeline.
- **Failure**: Gantt-style precision without real dates; roadmap used as a promise; dependencies hidden.
- **Check**: dates are real (or labeled indicative); every dependency is visible.

---

## Layout algorithm notes

- **Layered (Sugiyama)**: use for DAGs/architecture; minimize edge crossings by ordering within layers; Graphviz `dot` is a reliable draft.
- **Force-directed**: only for exploratory networks; fix seed, run to convergence offline, freeze positions for the deck.
- **Tree**: for hierarchy; use tidy tree layout with fixed node widths; avoid radial trees for deep hierarchies.
- **Orthogonal routing**: for engineering/system diagrams; prefer right angles, rounded 4–8 px corners, and explicit junctions.
- **Manual editorial**: for ≤ 15 nodes; gives the best composition but requires collision checks at 1280×720.

## Quality gates

1. The diagram answers one stated question.
2. Reading direction and legend are explicit.
3. Every edge is labeled or covered by a legend.
4. No edge crosses a node; label collisions resolved.
5. Node styling encodes meaning or is neutral.
6. Labels legible at projection size; no rotated body text.
7. Reveal order matches the explanation; final state complete.
8. Interaction has a keyboard path and a text alternative.
9. Exported static state is readable without interaction.
10. Domain expert has reviewed symbols/mechanism for accuracy.
