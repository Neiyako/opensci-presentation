# Module Loading

A skill name is not a capability. Loading a module means reading its rules and being able to quote them. This file defines which modules a task must load, how the load is proved, and how conflicts between modules are resolved.

## Task type → required modules

A task may have several types; load the union. "Complete work" is always added when the artifact is a final delivery.

| Task type | Required modules | Required references |
| --- | --- | --- |
| Complete presentation work | presentation-director, content-analysis, storytelling, art-direction, design-language, layout-engine, visual-qa | visual-engine README + generation-workflow, qa checklist/rubric, ACQAS |
| Scientific research | scientific-visualization, visual-assets, typography, color-design | visualization catalog + scientific-integrity, type-system, asset-curation |
| Engineering defense | layout-engine, diagram-engineering, three-dimensional (when spatial), motion-design | card-grammar, diagram catalog, 3d catalog |
| Product / startup pitch | storytelling, art-direction, layout-engine, interaction-design | narrative-structure, composition-rhythm, interaction catalog |
| 3-D / spatial | three-dimensional, frontend-engineering | scenes.md, 3d catalog, performance.md |
| Dynamic visual | motion-design, frontend-engineering | motion-engine.md, motion-patterns catalog, performance.md |
| PPT defense / live talk | presentation-navigation, presentation-director | presentation.md, fragments.md, presenter test |
| Image-heavy / art feature | visual-assets, visual-qa, art-direction | asset-curation, sources-and-licenses, qa checklist |
| Interactive artifact | interaction-design, accessibility, visual-qa | interactions.md, interaction catalog, accessibility |
| Responsive report | layout-engine, frontend-engineering, accessibility, visual-qa | card-grammar §8–9, performance-offline, qa §16 |
| Style rotation / multiple looks | style-atlas, design-language, art-direction | rotation-playbook, style-atlas catalog |
| Infographic / explanatory graphic | infographic-design, layout-engine, scientific-visualization | infographic catalog, diagram catalog |
| Charts / data story | scientific-visualization, color-design, typography | visualization catalog, scientific-integrity, dataviz rules |
| Delivery / offline / print | deployment-delivery, frontend-engineering | performance-offline, install/usage docs |
| Rescue / fix an existing work | presentation-director, visual-qa + the modules owning the defect | the failing audit's contract |

A module that appears only as a name in the routing table is not loaded. If a task crosses categories, load all of them; do not infer one module's rules from another's summary.

## Loading proof

`qa/acqas/<work>/loading.json`:

```json
{
  "work": "east-climate",
  "taskType": ["scientific-research", "art-feature", "presentation"],
  "mode": "strict",
  "modules": [
    {
      "id": "art-direction",
      "path": "skills/art-direction/SKILL.md",
      "rules": [
        "verbatim sentence copied from the module",
        "second verbatim sentence copied from the module"
      ]
    }
  ],
  "references": [
    {
      "id": "visual-engine",
      "path": "references/visual-engine/README.md",
      "rules": ["verbatim sentence", "second verbatim sentence"]
    }
  ]
}
```

`acqas validate` checks:

1. Every required module for the declared task types is present.
2. Every `path` exists and is readable.
3. Every `rules` entry appears verbatim in that file (normalize whitespace only).
4. At least two rules per module/reference, unless the file is shorter than 1,200 characters.
5. The `mode` matches the manifest.

A quote that does not appear in the file is worse than no quote: it is evidence of not reading. The validator treats it as an error, not a warning.

## Dependency map

```
presentation-director
├── content-analysis → storytelling
├── art-direction → design-language → layout-engine
├── visual-assets → asset-curation → check-assets
├── color-design, typography
├── motion-design → presentation-engine/motion-engine
├── interaction-design → presentation-engine/interactions
├── three-dimensional → presentation-engine/scenes
├── presentation-navigation → presentation-engine/presentation + fragments
├── frontend-engineering → performance
└── visual-qa → deck-audit / audit-visual / motion probe / perf audit / critic

style-atlas → design-language (tokens) + art-direction (direction)
scientific-visualization → color-design (semantic color) + typography (labels)
infographic-design → layout-engine (composition) + diagram-engineering (structure)
deployment-delivery → frontend-engineering (build/offline) + visual-qa (final evidence)
```

## Conflict resolution

When two documents disagree, use this order:

1. **User requirement** — always wins; if it conflicts with a default, record the deviation.
2. **ACQAS gate** — decides what can be released and what counts as evidence.
3. **`references/visual-engine/`** — wins for composition, type, color, cards and assets.
4. **`references/presentation-engine/`** — wins for runtime behavior: fragments, presenter, scenes, interaction, motion, performance.
5. **`references/qa/`** — wins for verdict semantics and the 100-point rubric.
6. **Skill prose** — otherwise authoritative for its own domain.

A conflict that cannot be resolved by this order is a documentation defect: record it in the delivery report and fix the older document at the cause.

## Load only what the decision needs

Do not load the full library for a one-line fix. The routing table in `SKILL.md` and the matrix above are minimums, not maximums. Loading extra references is allowed; skipping a required one is not.
