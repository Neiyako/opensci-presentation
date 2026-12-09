# Requirement Manifest & Traceability

The manifest is the single source of truth for what the user asked for and what was actually proven. It lives at `qa/acqas/<work>/requirements.json` and is validated against [requirement-manifest.schema.json](requirement-manifest.schema.json).

## Traceability chain

Every requirement carries one chain:

```
request.md quote → manifest requirement → implementation path → verification method → evidence file → status
```

A chain with a missing link cannot end in `VERIFIED`.

## Fields that matter

| Field | Rule |
| --- | --- |
| `id` | `R001`–`R999`, unique, never reused after deletion |
| `source` | `user` for a verbatim request, `derived` for an inference, `simulated-pressure-test` for harness scenarios |
| `sourceQuote` | verbatim substring of `request.md` for `user` requirements |
| `type` | one of the manifest types; drives which audits are required |
| `priority` | `MUST`, `SHOULD`, `MAY` |
| `modules` | skills/references that own the implementation |
| `plan` | one or more sentences describing the chosen approach |
| `verification` | the exact method: script id, browser check, presenter check, critic sign-off |
| `implementation` | repo-relative paths that actually contain the work |
| `evidence` | repo-relative paths produced by a real run |
| `status` | see the state machine below |
| `blocker` | required for `BLOCKED`; names what is missing and the smallest decision needed |
| `exemption` | required for `EXEMPTED`; reason, approver, timestamp |

## State machine

```
NOT_STARTED → IN_PROGRESS → IMPLEMENTED → VERIFIED
        ↘         ↘            ↘
         BLOCKED   BLOCKED      BLOCKED
EXEMPTED is reachable from any state only through a user-approved amendment.
VERIFIED regresses to IMPLEMENTED when evidence is stale, deleted, or contradicted by a later audit.
```

Definitions:

- **NOT_STARTED** — no implementation and no evidence.
- **IN_PROGRESS** — actively being built; may have partial implementation.
- **IMPLEMENTED** — implementation paths exist; not yet browser-verified. This is not delivery.
- **VERIFIED** — implementation exists, verification ran, evidence exists and is fresh, and the named audit covers this requirement's scope.
- **BLOCKED** — an external condition prevents execution; the blocker is recorded.
- **EXEMPTED** — the requirement was explicitly waived by the user. The reason and approval are recorded.

`IMPLEMENTED ≠ VERIFIED` is the most important line in this document. A button that exists is not a working interaction. A canvas that mounts is not a running scene. A page that renders is not a visually accepted page.

## Verification methods

| Method | Evidence must show |
| --- | --- |
| `deck-audit` | JSON verdict, all slides, per-slide screenshots |
| `visual-audit` | JSON verdict, desktop + mobile screenshots, 0 overflow at 390 px |
| `motion-probe` | per-slide idle/step/interaction pixel deltas, pause/resume, reduced-motion static frame |
| `perf-audit` | ready/switch medians, FPS samples, memory, WebGL contexts, failed requests |
| `interaction-test` | selector, action, expected state, observed state, pass boolean |
| `presenter-test` | popup step sync, notes absent from audience canvas, timer/black-screen result |
| `asset-audit` | `check-assets.mjs` PASS with item count |
| `critic` | sign-off with screenshot citations; no open blocker |

A requirement may name more than one method; all named methods must pass.

## Amendments

The manifest is not immutable against the user — it is immutable against the agent.

- A new request adds a requirement and an `amendment` with `approvedBy: "user"` (or `simulated-pressure-test` in a harness scenario).
- Removing a requirement, downgrading a priority, or changing `sourceQuote` requires an amendment naming the affected ids.
- `acqas validate` snapshots the manifest on every successful run. Removing a requirement present in the last snapshot without an amendment is an error even if the schema is otherwise valid.
- Changing `request.md` requires an amendment carrying the new SHA-256. Silently rewriting the request to match what was built is the exact failure this rule exists to stop.

## Anti-gaming checks performed by `acqas validate`

1. Schema validity and unique ids.
2. `sourceQuote` appears verbatim in `request.md` for `user` requirements.
3. Every candidate requirement sentence extracted at `init` is mapped or explicitly dismissed with a reason.
4. `VERIFIED` has implementation, evidence, verification, existing files, and fresh timestamps.
5. `BLOCKED` has a blocker.
6. `EXEMPTED` has a user (or harness) approver; a MUST exemption without approval is an error.
7. Snapshot diff: no silent removal, downgrade, or reword.
8. `request.md` hash matches the manifest, unless an amendment carries the new hash.
9. Mode rules: `rapid` requires `prototype: true`; `balanced` requires a simplifications list; a user request for a complete work cannot run `rapid`.
10. Plan and loading records cover every requirement and quoted rule.

## Minimal example

```json
{
  "id": "R004",
  "source": "user",
  "sourceQuote": "必须有可交互的雷达扫描场景",
  "type": "three-d",
  "priority": "MUST",
  "modules": ["three-dimensional", "interaction-design"],
  "plan": "Scene registry entry with sweep geometry; pointer scrub changes bearing; legend maps angle to distance.",
  "verification": "interaction-test + motion-probe + perf-audit",
  "implementation": ["examples/robotics/slides/perception.ts", "engine/src/scenes.ts"],
  "evidence": [
    "qa/interactions.json",
    "qa/acqas/robotics/interactions.json",
    "qa/motion/robotics.json",
    "qa/perf/robotics.json"
  ],
  "status": "VERIFIED"
}
```

Note that the example names four evidence files across three audits. A screenshot alone would not verify a scene requirement.
