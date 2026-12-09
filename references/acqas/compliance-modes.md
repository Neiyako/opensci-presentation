# Compliance Modes

The mode defines how much may be simplified. It never changes what counts as evidence. A lower mode cannot turn an unverified feature into a verified one.

The mode is recorded in `requirements.json` and in `loading.json`. `STRICT` is the default. The agent may raise the mode at any time; lowering it requires an explicit user request and an amendment.

## STRICT

Use for delivery, public release, a defense, a client pitch, or any request that says "complete", "final", "polished", or "ready to present".

- Every applicable MUST is implemented and verified.
- All modules required by the task matrix are loaded and quoted.
- Every page/slide is captured and audited; a report is audited at desktop and 390 px.
- Motion, interaction, presenter, performance and offline evidence are produced when the requirement touches them.
- The pre-delivery critic runs all four dimensions.
- The gate must return `PASSED`. `PASSED WITH LIMITATIONS` is allowed only for named, non-core limitations the user accepts; it is not a way to ship a failed MUST.
- No silent omission, no self-exemption, no requirement downgrade.

## BALANCED

Use only when the user explicitly asks for a faster or simpler pass (for example: "先出个能看的版本", "quick version", "don't overdo the decoration").

Allowed reductions:

- fewer decorative background layers, while keeping 2–3 named systems and readable scrims;
- no secondary ambient motion beyond the single primary ambient system;
- fewer optional interactions, while every promised interaction still works;
- fewer assets, while every used asset is scored, licensed and one-slot;
- shorter build notes and a shorter handoff.

Still required:

- a valid manifest; every user MUST remains a MUST;
- real browser verification of every page/slide and every core interaction;
- console, failed-request, overflow, reduced-motion and keyboard checks;
- the pre-delivery critic;
- an explicit `simplifications` list, each entry naming the area, the reduction, and who approved it.

A BALANCED delivery is `PASSED WITH LIMITATIONS` unless every MUST is fully verified and the only reductions are non-core decoration, in which case `PASSED` is allowed with the reductions listed.

## RAPID

Use for prototypes, drafts and internal explorations only. A user request for a complete work cannot be executed in RAPID.

Allowed reductions:

- simplified visual identity and fewer type/color systems;
- few or no assets;
- simple transitions instead of a motion system;
- reduced interaction complexity;
- abbreviated notes.

Still required:

- the work runs in a real browser and every page loads without blocking errors;
- the word `PROTOTYPE` appears in the artifact and in the delivery report;
- the manifest records `prototype: true`;
- everything not implemented is `NOT_STARTED`, `IMPLEMENTED` or `BLOCKED` — never `VERIFIED`;
- no fabricated data and no fake controls.

RAPID can never return `PASSED`. Its best verdict is `PASSED WITH LIMITATIONS`, and the report's first line is `PROTOTYPE — NOT A FINAL DELIVERABLE`.

## Mode changes

| Change | Requirement |
| --- | --- |
| Raise mode | Allowed; record the reason |
| Lower mode before Phase 2 | User request quoted in an amendment |
| Lower mode after Phase 2 | User approval plus a re-plan; earlier evidence may be stale |
| `rapid` on a complete-work request | Forbidden; the gate rejects it |
| `balanced` without simplifications | Invalid manifest |
| Any mode used to skip the user's explicit requirement | Forbidden in every mode |

## What the gate enforces

- `rapid` must have `prototype: true`; report label must exist.
- `balanced` must have at least one recorded simplification if it claims a reduction; reductions touching a user MUST require user approval.
- `strict` rejects any `simplifications` entry that affects a MUST.
- The mode never changes the audit freshness rule: stale evidence is stale in every mode.
