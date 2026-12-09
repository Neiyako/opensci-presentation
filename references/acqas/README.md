# ACQAS — Agent Compliance & Quality Assurance System

ACQAS is the execution contract above every skill in this repository. It exists because a capable agent can still fail in ways that look like success: skipping a module it never read, treating a `SHOULD` as optional, replacing a live scene with a screenshot, testing only the cover, or writing `PASS` without evidence.

ACQAS makes those failures visible, recorded, and blocking.

**Scope.** Every presentation, report, or rescue produced with these skills. [ACQAS](../acqas/README.md) applies in full to a work whose deliverable is a browser artifact. The protocol's phases and evidence also apply when a skill change alters what the engine emits.

## Invariants

1. **Requirements before pixels.** A work starts with a verbatim request and a requirement manifest. No manifest, no implementation.
2. **Implemented is not verified.** Code existing proves nothing. A requirement is `VERIFIED` only with fresh, machine-generated evidence at the stated scope.
3. **No silent reduction.** Requirements are never deleted, downgraded, or self-exempted. A change needs a recorded user amendment.
4. **No source-only verdicts.** Visual, motion, interaction, and performance claims require real browser artifacts with environment metadata.
5. **All scope, not the cover.** A deck audit covers every slide; a report audit covers desktop and mobile. Sampling must be declared and is never a pass for unexamined pages.
6. **`NOT_RUN` is not `PASS`.** Missing evidence blocks release. A gate cannot infer success from silence.
7. **Modes change scope, never truthfulness.** `STRICT`, `BALANCED`, and `RAPID` differ in what may be simplified, never in whether results are honest.
8. **The gate is code.** `scripts/acqas.mjs` computes the release verdict from files. Prose in a handoff cannot overrule it.

## The loop

| Phase | Name | Exit artifact |
| --- | --- | --- |
| 0 | Read the specs | `loading.json` with verbatim rule quotes |
| 1 | Parse the request | `request.md` + `requirements.json` |
| 2 | Plan before building | `plan.md` with the eight plans |
| 3 | Implement in modules | implementation + per-module checks |
| 4 | Verify in a real browser | audit JSON, screenshots, interaction logs |
| 5 | Fix at the cause | rerun evidence + updated statuses |
| 6 | Final acceptance | `critic.json`, `gate.json`, `delivery-report.md` |

The binding detail is in [execution-protocol.md](execution-protocol.md).

## Files

| File | Owns |
| --- | --- |
| [execution-protocol.md](execution-protocol.md) | Phase 0–6, entry/exit criteria, required artifacts |
| [requirement-manifest.md](requirement-manifest.md) | Manifest fields, status rules, traceability, amendments |
| [requirement-manifest.schema.json](requirement-manifest.schema.json) | Machine schema enforced by `acqas validate` |
| [compliance-modes.md](compliance-modes.md) | `STRICT` / `BALANCED` / `RAPID` boundaries |
| [forbidden-shortcuts.md](forbidden-shortcuts.md) | F01–F24 and how each is detected |
| [module-loading.md](module-loading.md) | Task type → required modules, dependency map |
| [pre-delivery-critic.md](pre-delivery-critic.md) | Independent defect hunt and `critic.json` |
| [delivery-report.md](delivery-report.md) | Final report template and verdict rules |
| [audit-2026-12.md](audit-2026-12.md) | 35-gap skill/engine audit with closed, partial and open status |

## Commands

```bash
# Phase 1 — create request.md, baseline.json and a manifest skeleton
node scripts/acqas.mjs init --work <id> --mode strict --artifact deck --request <file>

# After every manifest edit — schema, status, traceability, freshness, tamper checks
node scripts/acqas.mjs validate --work <id>

# Static forbidden-shortcut scan (placeholders, dead links, fake assets, remote deps)
node scripts/acqas.mjs scan --work <id>

# Phase 6 — aggregate browser evidence and compute the release verdict
node scripts/acqas.mjs gate --work <id>

# Generate the delivery report from the manifest, gate and audits
node scripts/acqas.mjs report --work <id>

# Verify the gate itself: fixtures + fault injection (not a real agent test)
node scripts/acqas.mjs selftest

# Browser evidence (dev server running; BASE_URL defaults to the local Vite URL)
BASE_URL=http://127.0.0.1:5173 node scripts/acqas-motion.mjs --work <id> --limit 12
BASE_URL=http://127.0.0.1:5173 node scripts/acqas-probes.mjs --work <id>

# Rebuild and gate the three simulated pressure-test works
node scripts/acqas-pressure.mjs --all
```

Exit codes: `0` = `PASSED` or `PASSED WITH LIMITATIONS`; `1` = `FAILED`; `2` = `BLOCKED`; `3` = usage or manifest error.

## What the gate consumes

| Evidence | Produced by | Required when |
| --- | --- | --- |
| `qa/deck-audit/<work>.json` + slide PNGs | `scripts/deck-audit.mjs` | artifact is `deck` |
| `qa/visual/<work>/audit.json` + screenshots | `scripts/audit-visual.mjs` | artifact is `report` |
| `qa/motion/<work>.json` | `scripts/acqas-motion.mjs` | any motion or 3-D requirement |
| `qa/perf/<work>.json` | `scripts/perf-audit.mjs` | WebGL, continuous motion, or a performance requirement |
| `qa/interactions.json` or `qa/acqas/<work>/interactions.json` | `scripts/interact.mjs` | any interaction requirement |
| `qa/acqas/<work>/presenter.json` | presenter test | speaker view, notes, or timer requirement |
| `qa/acqas/<work>/critic.json` | pre-delivery critic | always |
| `qa/acqas/<work>/forbidden.json` | `acqas scan` | always |
| asset manifest check | `scripts/check-assets.mjs` | any external or generated asset |

A missing required file is a failed check, not an exemption.

## Verdicts

- **PASSED** — every applicable MUST is `VERIFIED`; every hard gate passes; no open critic blocker; no required audit is `NOT_RUN`.
- **PASSED WITH LIMITATIONS** — core gates pass; named, disclosed limitations remain (a `CONDITIONAL_PASS` audit, a `SHOULD` exemption, a `RAPID` prototype label). The limitations are listed in the delivery report.
- **FAILED** — any MUST not `VERIFIED`, any hard gate fails, any forbidden-shortcut critical finding, missing/stale evidence, or an unresolved critic blocker.
- **BLOCKED** — an external condition prevents execution (missing dependency, unavailable runtime, missing user input). The blocker and the smallest decision needed are reported. `BLOCKED` is never a release.

## Relation to existing audits

ACQAS does not replace the engine audits. It aggregates them and refuses to let one stand in for another:

- `deck-audit.mjs` proves every slide renders without clipped content, duplicate frames, zero-opacity leftovers, or console errors.
- `audit-visual.mjs` proves a responsive report at desktop and 390 px.
- `acqas-motion.mjs` proves motion is actually running in this work, not merely declared.
- `perf-audit.mjs` proves navigation, memory, WebGL context and mobile budgets.
- `check-assets.mjs` proves the asset ledger.
- `critic.json` carries the judgments a script cannot make: relevance, focal hierarchy, reading path, anti-template, scene purpose. It cites screenshots; it cannot be signed without them.

## Pressure-test provenance

`qa/acqas/pressure-test/` records the three-work stress test. A manifest with `"provenance": "simulated-pressure-test"` was built by the QA harness, not by an external agent. Reports must label it **SIMULATED**. This is evidence that the protocol rejects bad delivery; it is not evidence that a third-party agent followed the protocol.
