---
name: content-analysis
description: Extracts the claim chain, evidence ledger, definitions, uncertainties, and audience constraints from papers, reports, code, datasets, and rough notes before any slide is designed. Separates measured, simulated, designed, assumed, and missing evidence. Use at the start of a scientific, engineering, or product deck. Triggers: "分析这份材料", "提取论点", "证据链", "这篇论文怎么讲", "source material", "claim extraction". Not for writing the narrative arc (use storytelling) or designing slides (use art-direction).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Content Analysis

## Role

Turn raw material into a defensible content model. The output is not a summary; it is a map of what the audience can be asked to believe, and why.

## Inputs

- Papers, preprints, reports, code, notebooks, datasets, meeting notes, or a verbal brief.
- Audience, venue, time budget, and decision the audience must make.
- Known constraints: confidentiality, unreleased results, legal review, required disclaimers.

## Workflow

1. **Inventory the material.** List sources, dates, authors, versions, and what each source actually supports. Note missing sections, dead links, and contradictions.
2. **Extract claims.** Write each claim as a falsifiable sentence. Reject vague nouns ("efficiency", "robustness") until they are operationalized.
3. **Classify evidence.** For each claim, record:
   - `measured`: real observation with method and sample;
   - `simulated`: model output, clearly labelled;
   - `designed`: target, specification, or architecture decision;
   - `assumed`: stated assumption without evidence;
   - `missing`: needed but absent.
4. **Map the argument.** Build a claim graph: which claims support the main claim, which contradict it, which are prerequisites, which are out of scope.
5. **Find the tension.** Identify the strongest counter-evidence, the biggest uncertainty, and the most likely audience objection. A deck without tension is a list.
6. **Define terms.** Write one-line definitions for every technical term the audience may not share. Prefer the audience's vocabulary; keep the field's precision.
7. **Audience model.** State what they already know, what they will doubt, what they need to decide, and what they will remember a week later.
8. **Cut.** Remove claims that are interesting but not load-bearing. Remove evidence that cannot be explained in the time budget. Remove decorative statistics.

## Evidence ledger format

| Claim | Evidence | Source | Status | Confidence | Slide |
| --- | --- | --- | --- | --- | --- |
| ... | ... | DOI / file / experiment ID | measured / simulated / designed / assumed / missing | high / medium / low | ... |

The ledger is the single source of truth. If a slide number is not in the ledger, it is not allowed on a slide.

## Decision rules

- A number without a source is a design target at best; label it or remove it.
- A simulation result must say `SIMULATED` on the same slide, not only in the appendix.
- A pilot or demo must not be described as a deployment.
- Correlation is not causation; do not let a chart title imply otherwise.
- "Significant" requires a statistical definition; otherwise use "large" or "visible" and explain.
- If two sources disagree, show the disagreement. Do not average it away.
- If the material is confidential, mark the deck and avoid external uploads.

## Output

```
THROUGH-LINE: one sentence
CLAIMS: N (load-bearing)
EVIDENCE: measured N / simulated N / designed N / assumed N / missing N
TENSION: strongest counter-evidence or objection
AUDIENCE: knows / doubts / decides / remembers
CUTS: what was removed and why
RISKS: claims that must not be overstated
```

## Quality bar

- Every load-bearing claim has a source and a status.
- The strongest counter-evidence is named, not hidden.
- Definitions are short and use the audience's language.
- No orphan statistic survives without a job.
- The content model can generate the narrative arc without re-reading all sources.

## Anti-patterns

- A summary that preserves the paper's order instead of the argument's order.
- Quoting an abstract as if it were evidence.
- Mixing lab, simulation, and field results in one undifferentiated chart.
- Adding a market-size number because decks "usually have one".
- Hiding a failed test in an appendix.
