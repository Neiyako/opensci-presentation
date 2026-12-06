---
name: diagram-engineering
description: Designs and implements accurate, explorable system diagrams: architecture, data flow, control flow, network topology, algorithms, mechanical structure, circuits, and timelines, with layout, crossing avoidance, progressive construction, and interaction. Use when relationships, structure, or process must be shown. Triggers: "架构图", "系统图", "流程图", "拓扑图", "技术路线", "原理图", "architecture diagram", "data flow", "explorable diagram", "progressive diagram". Not for statistical charts (use scientific-visualization) or purely typographic compositions (use layout-engine).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Diagram Engineering

## Role

Make structure understandable. A diagram is a model of relationships: nodes, edges, direction, grouping, and hierarchy. Engineering the diagram means choosing the right graph form, laying it out without ambiguity, and letting the audience explore complexity in layers instead of facing a wall of boxes.

## When to invoke

- A slide must explain system architecture, a pipeline, a control loop, a network, a mechanism, or a process.
- A static flowchart is technically correct but unreadable at presentation size.
- The audience needs to inspect nodes, trace paths, or compare states.
- A diagram must be built step by step during a talk.

## Inputs

- The relationship model: entities, connections, direction, cardinality, groups, and external boundaries.
- The single question the diagram must answer.
- Node and edge labels, including units or protocols where relevant.
- Interaction budget and target technology (SVG, Canvas, D3, Mermaid, Graphviz, Three.js).
- Color, type, and motion tokens.

## Workflow

1. Model the graph before styling it. List nodes, edges, direction, type, and grouping. Identify the entry point, the primary path, and the boundary of the system. Remove nodes that do not change the answer.
2. Map the relationship to a diagram family:
   - Layered DAG for architecture and data pipelines.
   - Orthogonal flow for control logic and procedures.
   - Force or circular layout for networks with no natural hierarchy.
   - Swimlanes for responsibilities across actors.
   - State machine for modes and transitions.
   - Sequence diagram for time-ordered messages.
   - Exploded or cutaway view for physical structure.
   - Timeline or route map for staged plans.
3. Choose layout direction. Left-to-right for data and value flow; top-to-bottom for hierarchy and decisions; radial for hub-and-spoke systems. Keep the primary reading direction consistent across the deck.
4. Control density. Aim for 5-9 primary nodes per view. Above 12, introduce grouping, progressive reveal, or drill-down. Do not solve density by shrinking labels below 14 px.
5. Route edges to avoid crossings. Use layered ranking (Sugiyama-style) for DAGs, orthogonal routing with rounded corners, and edge bundling only when the bundle itself is meaningful. Never route an edge through a node or label.
6. Encode semantics in line style: solid for primary flow, dashed for secondary or optional, dotted for inferred or planned, thick for volume, colored for category. Provide a legend only when the encoding is not self-evident.
7. Design the reveal sequence. Build the diagram in the order the argument needs: boundary, then core nodes, then connections, then annotations, then the failure path or edge case. Each step must be understandable on its own.
8. Add interaction that answers real questions: hover to highlight a path, click to expand a subsystem, zoom/pan for large graphs, toggle between logical and physical views, step controls for time. Provide a reset and keyboard equivalents.
9. Animate construction with purpose: nodes appear at 200-320 ms with 40-80 ms stagger; edges draw over 300-500 ms; no looping motion that distracts from speech. Respect reduced motion.
10. Validate legibility in both light and dark themes, at 1600x900 and 1366x768, and with the longest realistic labels. Check crossings, label collisions, and edge ambiguity.

## Decision rules

- If the diagram needs a paragraph to explain its notation, the notation is wrong.
- Direction must be visually obvious. Arrowheads, reading order, and layout must agree.
- One diagram answers one question. Split logical, physical, and deployment views.
- Prefer direct labels on nodes over a separate legend.
- Group with containers and whitespace before adding color.
- Do not use 3D for abstract graphs; depth adds ambiguity without information.
- Interactive diagrams must have a static default state that already communicates the main idea.
- If a diagram is only decorative, remove it and use type or a photograph.
- Mermaid/Graphviz output is acceptable for drafts, but presentation diagrams need layout and type control.

## Quality bar

- The primary path is traceable in under five seconds.
- No edge crosses a node or label; crossings are minimized and justified.
- Labels are legible at 1366x768 and do not collide.
- The diagram is understandable in grayscale and with color-vision simulation.
- Interaction has visible affordances, keyboard access, and a reset.
- Progressive steps each make sense without the previous narration.
- Light and dark variants both pass contrast and retain hierarchy.
- The diagram's claims match the source architecture; no invented components.

## Anti-patterns

- A static 40-node architecture diagram with 8 px labels.
- Decorative arrows that do not represent real flow.
- Mixed arrow styles with no meaning.
- Every node the same size and color, erasing hierarchy.
- A legend that maps six colors to six categories the audience must memorize.
- An interactive diagram with no static takeaway.
- 3D network graphs that hide connections behind nodes.
- Using Mermaid defaults in a premium deck without restyling.

## Reference loading

- `references/visualization/` for diagram families and layout cases.
- `references/layout-patterns/` for architecture and process compositions.
- `references/interaction-patterns/` for hover, drill-down, zoom, and step controls.
- `references/motion-patterns/` for construction and path-highlight motion.
- `references/frontend-engineering/` for SVG/D3/Canvas implementation and cleanup.

## Hand-off

Return to `presentation-director`: graph model, diagram family, layout direction, reveal steps, interaction map, and rendered light/dark evidence. Pass the composition slot to `layout-engine`, the visual encoding to `color-design`, and the implementation contract to `frontend-engineering`.
