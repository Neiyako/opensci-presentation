# Narrative Structure

A deck is an argument delivered over time, not a document paginated. Every slide has a narrative job; slides that only "contain information" should be cut, merged, or moved to an appendix.

## 1. Three canonical arcs

### Scientific talk (12–18 min, ~12–16 slides)

1. **Anomaly or question** — a specific observation that does not fit the current account.
2. **Gap** — what is unknown, why it matters, what fails without it.
3. **Approach** — one-sentence method, then a system/method diagram.
4. **Evidence I** — the primary result, one chart, fully legible.
5. **Evidence II** — robustness: controls, ablations, uncertainty, replication.
6. **Mechanism** — why the result happens, not just that it does.
7. **Limits** — what the data cannot support; pre-empt the strongest objection.
8. **Implication** — what changes for the field, one concrete next step.

Rule: never show a result before the audience knows what question it answers. Never show a mechanism before the result it explains.

### Engineering defense (15–25 min, ~14–20 slides)

1. **Operational problem** — environment, constraints, cost of failure.
2. **Requirements** — numbered, testable, with thresholds.
3. **System overview** — one architecture plate the audience will return to.
4. **Subsystem deep dives** — sensing → perception → planning → control → actuation, each with a diagram and a measured number.
5. **Integration** — data flow, timing, failure propagation.
6. **Test evidence** — bench, field, edge cases; show the failure you fixed.
7. **Reliability/safety** — redundancy, degraded modes, limits.
8. **Delivery** — what is built, what is prototype, what is planned. Never blur these.

Rule: every claim of capability is paired with a test condition. "Works" is not evidence; "works at X under Y" is.

### Product pitch (8–12 min, ~10–14 slides)

1. **Tension** — a concrete moment of friction, not a market-size slide.
2. **Insight** — the non-obvious observation that reframes the problem.
3. **Reveal** — the product as an experience; one hero image or live demo.
4. **Proof** — three moments where the product changes the outcome.
5. **How it works** — only enough architecture to make it credible.
6. **Why now / why us** — a structural advantage, not a list of features.
7. **Business logic** — one unit-economics or adoption loop, not a fantasy TAM.
8. **Vision + ask** — the world if this works, and the specific next step.

Rule: features are evidence for a claim, never the claim itself.

## 2. Slide-level narrative jobs

Assign one job per slide. If a slide has two jobs, split it; if none, cut it.

| Job | Function | Typical form |
|---|---|---|
| Hook | Create a question or tension | Full-bleed image, single number, anomaly |
| Orient | Tell the audience where they are | Chapter divider, map, timeline |
| Claim | State the takeaway before evidence | Oversized sentence, one line |
| Prove | Supply evidence for the claim | Chart, table, experiment plate |
| Explain | Show mechanism or process | Diagram, animation, cross-section |
| Contrast | Sharpen a distinction | Before/after, two-state split |
| Qualify | Bound the claim | Limits slide, error bars, caveats |
| Transition | Reset attention | Chapter divider, quote, quiet slide |
| Synthesize | Recombine into a conclusion | One diagram + three implications |
| Close | Leave a durable sentence | Fullscreen statement, contact |

## 3. Evidence sequencing

Two valid orders; choose by audience skepticism.

- **Claim-first** (executives, mixed audiences): state the conclusion, then prove it. Works when attention is scarce. Risk: perceived arrogance if evidence is thin.
- **Evidence-first** (peer review, technical defense): build the observation, then the inference. Works when the audience will audit you. Risk: losing non-specialists.

Never mix orders within one section. A section that opens claim-first and then withholds the number reads as evasion.

Every evidence slide needs: the comparison baseline, the uncertainty, and the sample/condition. If space is short, put them in the caption, not in the speaker's memory.

## 4. Openings

Weak: agenda slide, "I'm going to talk about…", a stock photo of a lab.
Strong: a specific anomaly, a cost, a failed attempt, a 10-second demo, a map with one marked place, a number that is surprising and true.

If an agenda is required (long defense), make it a *map*: current position, three stations, not a bullet list.

## 5. Closings

Do not summarize slide by slide. Close with:

1. **One sentence** the audience should repeat.
2. **One image/diagram** that compresses the argument.
3. **One next step** (experiment, deployment, ask).

The acknowledgments and references live on a final quiet slide or appendix.

## 6. Timing and density map

For a 15-minute talk, budget roughly:

- opening: 90 s (1–2 slides)
- context/gap: 2 min (2 slides)
- approach: 2 min (2 slides)
- evidence: 6 min (4–5 slides)
- limits: 1.5 min (1 slide)
- implication/close: 2 min (2 slides)
- buffer: 1 min

Density should alternate: after a dense evidence plate, a quiet claim or divider. Do not stack three dense slides; working memory drops.

## 7. Speaker notes

Notes are not a transcript. Each slide gets:

- the one sentence to say first,
- the number/condition not on screen,
- the transition sentence to the next slide,
- the likely question and a one-line answer.

In the deck engine, notes live beside the slide definition so the presenter view and the exported handout stay in sync.
