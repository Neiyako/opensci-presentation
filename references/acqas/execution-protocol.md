# Execution Protocol

This protocol is mandatory for every work produced with these skills. Its purpose is to make a skipped step impossible to hide: each phase leaves a file the next phase and the final gate can check.

A phase is complete only when its exit artifact exists and passes `node scripts/acqas.mjs validate --work <id>`. Chat text, intentions, and "I will do it later" are not phase completion.

## Phase 0 — Read the specs

**Entry.** A user request exists.

**Required actions.**

1. Load `SKILL.md`.
2. Classify the task (scientific research, engineering defense, product pitch, editorial/art feature, mixed).
3. Load the modules the classification requires, using [module-loading.md](module-loading.md). Load every category the task touches; a mixed task loads the union.
4. Read each loaded module's implementation rules, not just its title. Record at least two verbatim rule quotes per module in `loading.json`.
5. Decide the compliance mode. Default `STRICT`; only an explicit user request may lower it. Record it.
6. Create the work's ACQAS directory: `qa/acqas/<work>/`.

**Exit artifact.** `qa/acqas/<work>/loading.json`:

```json
{
  "work": "robotics",
  "taskType": ["engineering-defense", "3d", "motion", "presentation"],
  "mode": "strict",
  "modules": [
    {
      "id": "motion-design",
      "path": "skills/motion-design/SKILL.md",
      "rules": [
        "verbatim quote from the module",
        "second verbatim quote from the module"
      ]
    }
  ]
}
```

`acqas validate` checks that each quoted rule actually appears in the named file. A module named but not read cannot produce quotes.

**Forbidden.** Writing HTML, TS, or CSS before this artifact exists. Loading only the entrypoint for a task that needs specialist modules. Quoting a paraphrase instead of the source.

## Phase 1 — Parse the request

**Entry.** Phase 0 passed.

**Required actions.**

1. Store the user's request verbatim in `qa/acqas/<work>/request.md`. Do not clean, translate, summarize, or reorder it. If the request arrived across several messages, append them in order under timestamps.
2. Run `acqas init` to create `baseline.json` and a manifest skeleton.
3. Convert every requirement into a manifest entry with a unique `R###` id, `sourceQuote`, type, priority, modules, plan, verification, implementation paths and evidence paths. `sourceQuote` must be a verbatim substring of `request.md`.
4. Where the request is silent, mark the derived decision `source: "derived"` and label the assumption in the plan. Where the request is ambiguous or missing evidence, ask the user or record a `BLOCKED` requirement; do not invent.
5. Run `acqas validate`. Fix every error before planning.

**Exit artifact.** A valid `requirements.json` and an unchanged `request.md`.

**Rules.**

- `IMPLEMENTED` is not `VERIFIED`.
- `VERIFIED` requires implementation paths, evidence paths that exist and are fresh, and a verification method.
- `EXEMPTED` requires a reason and user approval; it cannot be used to remove a user requirement.
- `BLOCKED` requires the blocker; it stays visible in the delivery report.
- Requirements added later are appended with new ids and an amendment record. Removing or downgrading an existing requirement requires a user-approved amendment.

## Phase 2 — Plan before building

**Entry.** Phase 1 passed.

**Required actions.** Write `qa/acqas/<work>/plan.md` with these sections, all non-empty:

1. **Artifact mode & page count** — `deck` or `report`, logical size, page/slide count, audience, time budget.
2. **Visual art direction** — content-derived direction, 5–7 tensions, 3–8 bans, Visual Style Profile, 1–2 design languages with rotation schedule if any.
3. **Narrative plan** — through-line, arc, one job per page, density map with at least 3 densities and no three consecutive equal.
4. **Layout plan** — grid structures (≥2), card shapes (≥3), focal + secondary counts, reading path, one deliberate variation per page.
5. **Asset plan** — search briefs, scoring rule, licensing, one binary one slot, expected manifest path.
6. **Motion plan** — for each page: motion type (ambient/content/spatial/interaction), purpose sentence, layer, tier behavior, reduced-motion behavior. State which single ambient system and which content-linked interaction the work uses, or why the art direction is deliberately static.
7. **Interaction plan** — each control, what state it changes, visible affordance, keyboard path, non-interactive fallback, empty/error state.
8. **Presentation plan** — slides with fragments, what each step reveals, skip path, presenter/notes behavior.
9. **Performance plan** — device class, FPS target, load budget, slide-switch budget, WebGL scene budget, motion ticker budget, mobile behavior.
10. **Verification plan** — requirement id → audit/evidence that will prove it.

`acqas validate` checks that every manifest requirement is referenced in the verification plan and that the plan's page count matches `pageCount`.

**Forbidden.** Starting from a fixed template and filling it with content. Generating all pages first and applying one CSS layer afterwards. A motion plan that says only "fade-in" for every page.

## Phase 3 — Implement in modules

**Entry.** Phase 2 passed.

**Required actions.**

For each module in the plan:

1. Re-read the module rules that apply to this implementation slice.
2. Implement the real capability, not a representation of it.
3. Run the slice in the browser.
4. Record the evidence path on the requirement.
5. Update the status honestly: `IN_PROGRESS` while it is being built, `IMPLEMENTED` when it exists but is not yet browser-verified, `VERIFIED` only after Phase 4's audit for that slice passes.

**Exit criteria.** Every MUST requirement is at least `IMPLEMENTED`; a key module that fails its own check cannot be counted toward completion of the work.

## Phase 4 — Verify in a real browser

**Entry.** The built artifact runs over HTTP (not `file://`).

**Required matrix.**

| Artifact | Viewports | Coverage |
| --- | --- | --- |
| `deck` | 1600×900 all slides; 1280×720 sample | every slide screenshot, overflow, console, fonts, backgrounds, cards |
| `report` | 1440×1000 and 390×844 | full page, overflow, headings, cards, interactions |
| motion | motion enabled and `reduce` | idle diff, step diff, interaction diff, pause/resume, hidden pause |
| presenter | desktop | notes isolation, step sync, timer, black screen |
| performance | desktop + 390×844 | ready, switch median, FPS (advisory), memory, WebGL contexts, failed requests |
| offline | production build | every page loads with network blocked |

**Required evidence.**

- `qa/deck-audit/<work>.json` + one PNG per slide for a deck.
- `qa/visual/<work>/audit.json` + desktop/mobile screenshots for a report.
- `qa/motion/<work>.json` when any motion or 3-D requirement exists.
- `qa/perf/<work>.json` when WebGL, continuous motion, or a performance requirement exists.
- `qa/interactions.json` or `qa/acqas/<work>/interactions.json` with assertions, not just console-error counts.
- `qa/acqas/<work>/presenter.json` when speaker view or notes are promised.
- `qa/acqas/<work>/offline.json` when offline delivery is claimed.

Every browser artifact must carry `generatedAt`, browser version, platform, and viewport. Evidence older than the newest source file is stale and cannot support `VERIFIED`.

**Rule.** Source inspection, type checks, builds, and Lighthouse scores supplement browser evidence; they never replace it.

## Phase 5 — Fix at the cause

**Entry.** Phase 4 produced at least one finding, or the gate/critic found one.

**Required actions.**

1. Record the defect in `critic.json` with id, severity, module, cause, evidence, requirement id.
2. Fix the cause. A layout defect is fixed in layout, not by shrinking the screenshot. A missing font is fixed by loading it, not by a fallback image.
3. Rerun the affected audit and any gate that could regress.
4. Update the defect to `fixed` with the rerun evidence, or `accepted` with a user-approved limitation.

**Exit criteria.** No open `critical` or `high` defect remains. A fix that changes layout reruns overflow and card checks. A fix that changes motion reruns the motion probe.

**Forbidden.** Listing a known defect only in the final report. Reusing round-1 screenshots after a round-2 fix. Deleting a failing check to make the artifact pass.

## Phase 6 — Final acceptance

**Entry.** Phases 0–5 passed.

**Required actions.**

1. Run the pre-delivery critic independently ([pre-delivery-critic.md](pre-delivery-critic.md)) and write `critic.json`.
2. Run `acqas scan` and resolve every `critical` finding.
3. Run `acqas gate`.
4. Run `acqas report` and deliver `delivery-report.md` with the gate verdict.
5. If the gate is `FAILED` or `BLOCKED`, do not call the work complete. Report the failing checks, the evidence, and the smallest decision needed.

**Exit criteria.** `gate.json` is `PASSED` or `PASSED WITH LIMITATIONS`, and the report's counts and verdict match the manifest and gate exactly.

## Stop conditions

Stop and report when:

- two consecutive rounds produce no new evidence;
- the same failure repeats twice without a new hypothesis;
- a required input or dependency is missing and cannot be resolved locally;
- a requirement needs data the user has not supplied;
- the requested result conflicts with honesty or accessibility;
- the environment cannot run the required browser evidence.

Report the blocker, its evidence, and the smallest decision needed. Do not silently downgrade the requirement, and do not switch to `RAPID` to make the blocker disappear.
