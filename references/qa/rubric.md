# Visual & Delivery QA Rubric (100 points)

This rubric is for the finished deck, not for the idea. Score only from evidence: browser screenshots, console logs, interaction tests, and recorded measurements. Visual quality cannot be inferred from code.

## Evidence labels

Every check ends with exactly one:

- **PASS** — executed, evidence recorded, meets the criterion.
- **CONDITIONAL_PASS** — meets the criterion with a documented limitation that does not affect the core claim.
- **FAIL** — executed, violates the criterion.
- **INSUFFICIENT_EVIDENCE** — evidence exists but is incomplete or ambiguous.
- **NOT_RUN** — not executed. `NOT_RUN` is not `PASS` and must not be reported as one.

Record: check id, label, evidence path/URL, viewport, browser, timestamp, notes.

## Hard gates (any failure → deck cannot ship, regardless of score)

1. No blocking JavaScript error on any slide; no unhandled promise rejection.
2. All core interactions work (navigation, overlay, at least one data interaction per data slide, 3D controls where promised).
3. No essential content overflows the 1600×900 canvas or is occluded at 1280×720.
4. No missing critical asset (image, font, model, chart) in the final build.
5. No fabricated data, results, citations, or claims; synthetic/demo data labeled.
6. No unfinished placeholder page, "Lorem ipsum", or dead control.
7. Offline mode opens every slide with network disabled (or the deck explicitly documents network-only features).
8. The deck is navigable by keyboard alone.

## Scoring

### A. Visual expression — 20

| Score | Descriptor |
|---|---|
| 20 | Distinct visual identity; strong focal hierarchy; intentional imagery/illustration/type; no template smell; consistent art direction with deliberate variation |
| 15–19 | Clear identity with minor generic moments; hierarchy mostly strong; imagery supports content |
| 10–14 | Competent but familiar; some slides rely on default cards/gradients; identity weak |
| 5–9 | Template-like; decorative effects without rationale; hierarchy inconsistent |
| 0–4 | Visually broken or incoherent |

Evidence: full-deck contact sheet + 3 full-size key slides. Audit against the anti-template list (rounded-card triads, purple gradient, glassmorphism everywhere, random glowing orbs, identical fade-ins, icon stuffing).

### B. Composition & layout — 15

| Score | Descriptor |
|---|---|
| 15 | Every slide has a content-driven composition; clear reading path; intentional whitespace; density varies by purpose; no accidental collisions |
| 11–14 | Strong layouts with 1–2 slides repeating a pattern; minor balance issues |
| 7–10 | Mostly safe two-column/card layouts; reading path occasionally unclear |
| 3–6 | Repeated template; crowding or large dead zones; weak focal points |
| 0–2 | Overlapping/overflowing content |

Evidence: per-slide screenshots at 1600×900 and 1280×720; layout-diversity check (no 3 consecutive slides with the same composition family).

### C. Color design — 10

| Score | Descriptor |
|---|---|
| 10 | Complete palette with roles; contrast verified; color supports hierarchy and data; light/dark considered; colorblind-safe charts |
| 8–9 | Coherent palette; minor contrast issues; accent use occasionally arbitrary |
| 5–7 | Pleasant but generic; gradients used as decoration; chart colors inconsistent |
| 2–4 | Clashing colors; contrast failures; color-only encoding |
| 0–1 | Unreadable |

Evidence: token file, contrast ratios, grayscale + deuteranopia screenshots of data slides.

### D. Motion — 15

| Score | Descriptor |
|---|---|
| 15 | Motion has narrative purpose; varied transitions tied to content; timing system respected; interruptible; reduced-motion version complete; no jank |
| 11–14 | Purposeful motion with 1–2 gratuitous moments; timing mostly consistent |
| 7–10 | Mostly fade-ins; motion decorative or repetitive; occasional jank |
| 3–6 | Everything animates; reading disrupted; no reduced-motion path |
| 0–2 | Broken animations or motion sickness |

Evidence: 20–30 s screen recording per deck; reduced-motion screenshots; performance trace during a transition; list of animation purposes.

### E. Interaction — 15

| Score | Descriptor |
|---|---|
| 15 | All promised interactions work; keyboard + touch; clear affordances; real data response; empty/error states; no dead buttons |
| 11–14 | Core interactions work; minor discoverability or keyboard gaps |
| 7–10 | Some interactions shallow or decorative; missing keyboard path |
| 3–6 | Buttons without behavior; interactions break state |
| 0–2 | Non-functional controls |

Evidence: interaction test log; keyboard-only walkthrough; screen recording of each data/3D interaction.

### F. Content expression — 10

| Score | Descriptor |
|---|---|
| 10 | Clear narrative arc; each slide has one job; claims supported by evidence; data labeled; sources present; no fabrication |
| 8–9 | Clear story with minor redundancy; evidence mostly supported |
| 5–7 | Information dump; weak transitions between ideas; some unsupported claims |
| 2–4 | Incoherent or misleading; key claims unsupported |
| 0–1 | Fabricated or irrelevant |

Evidence: slide-by-slide claim map; source list; synthetic-data labels; expert spot check if domain-specific.

### G. Engineering stability — 10

| Score | Descriptor |
|---|---|
| 10 | No console errors; no failed requests; clean lifecycle; offline works; build reproducible; performance within budget; memory stable |
| 8–9 | Minor warnings; one non-critical failed request; performance near budget |
| 5–7 | Console errors on some slides; memory/listener leaks; offline gaps |
| 2–4 | Crashes, blank slides, broken build |
| 0–1 | Does not run |

Evidence: console/network logs; build log; bundle sizes; two-pass memory check; offline test with Wi-Fi disabled.

### H. Adaptation & accessibility — 5

| Score | Descriptor |
|---|---|
| 5 | 16:9 scaling clean at 1920/1600/1366/1280; mobile preview handled deliberately; keyboard/ARIA/contrast/reduced motion verified |
| 4 | Minor adaptation or a11y gaps |
| 2–3 | Readable only at one resolution; keyboard or contrast failures |
| 0–1 | Unusable on a projector or by keyboard |

Evidence: screenshots at all four desktop resolutions + phone portrait; axe-core results; screen-reader spot check; contrast table.

## Total

- **≥ 85**: ship (hard gates must pass).
- **75–84**: conditional; fix the highest-severity issues and re-score.
- **< 75**: fail; return to art direction/composition.

A high score cannot override a hard gate. A passing hard-gate set cannot excuse a low visual score. Report both.

## Two-round protocol

**Round 1 — baseline**
1. Build and serve the deck.
2. Automated checks: console, network, overflow, fonts, keyboard map, reduced motion, viewports.
3. Screenshot every slide at 1600×900; build a contact sheet.
4. Score each dimension from evidence.
5. Write a defect list ranked by severity: blocker / major / minor.
6. Fix blockers and majors; do not polish minors yet.

**Round 2 — verification**
1. Rebuild; repeat all automated checks.
2. Re-screenshot every slide; compare against Round 1.
3. For key slides (opening, data, 3D, conclusion), iterate at least twice.
4. Re-score; attach evidence for every changed score.
5. Confirm no regression in previously passing checks.
6. Record the final verdict per dimension and overall.

## Defect severity

- **Blocker**: hard-gate failure (crash, overflow, missing asset, fabricated claim, dead core interaction).
- **Major**: breaks comprehension or a promised capability; visible at projection size.
- **Minor**: polish, spacing, timing nits; does not change meaning.

Fix order: blockers → majors → minors. Do not spend a round on minors while a blocker is open.

## Verdict integrity

- A verdict file must match the evidence. If a check was not executed, use `NOT_RUN`, not `PASS`.
- If a verdict file is validated by a project script, run it; a non-zero exit means the verdict is not reportable.
- Keep raw artifacts (screenshots, logs, JSON) next to the report; do not delete failing evidence.
- Never claim "visually verified" from code review or a Lighthouse score alone.
