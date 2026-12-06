---
name: storytelling
description: Turns an evidence ledger into a presentation narrative arc and slide beats with one job per slide, tension, pacing, and a memorable close. Use after content analysis and before visual direction. Triggers: "叙事结构", "怎么讲故事", "slide beats", "storyline", "deck flow", "开场和结尾", "pitch narrative". Not for extracting evidence (use content-analysis) or for visual style (use art-direction).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Storytelling

## Role

Decide the order in which the audience should learn, doubt, and believe. A deck is not a container for topics; it is a sequence of changes in the audience's model.

## Inputs

- The claim chain and evidence ledger from `content-analysis`.
- Audience model, time budget, and required decision.
- Constraints: disclosure, legal, confidentiality, live demo risk.

## Three arcs

### Research arc

1. Question the field can recognize.
2. Gap: what existing work cannot explain.
3. Method: the smallest mechanism that addresses the gap.
4. Evidence: one primary result, then convergence.
5. Limits: where the evidence stops.
6. Implication: what changes if the claim holds.

### Engineering arc

1. Mission and operating envelope.
2. Constraints that shape the architecture.
3. System decomposition and interfaces.
4. Tradeoffs and failure modes.
5. Validation: what passed, what is conditional, what failed.
6. Roadmap: what must be true before deployment.

### Product arc

1. A tension the audience feels.
2. The insight that reframes it.
3. The product as the consequence of the insight.
4. Proof: a real interaction, not a feature list.
5. Market and model, with honest assumptions.
6. The ask and the risk.

## Beat design

For each slide, write:

- **Job**: the one belief or understanding it creates.
- **Beat**: the change from the previous slide.
- **Evidence**: ledger rows used.
- **Tension**: what the audience should doubt here.
- **Visual verb**: reveal, compare, zoom, trace, filter, assemble, collapse.
- **Exit line**: the sentence that carries the audience to the next slide.

If a slide has two jobs, split it. If two adjacent slides have the same beat, merge or cut one.

## Pacing

- Open with a concrete tension, not an agenda. The agenda can be a quiet slide later.
- Alternate density: quiet → dense → quiet. Never three dense slides in a row.
- Put the hardest evidence before the emotional peak; the audience must earn the conclusion.
- Use one deliberate pause: a near-empty slide with a single sentence or number.
- End with a decision or an image, not a thank-you slide. "Questions?" can be a footer.

## Openings that work

- A contradiction between two accepted facts.
- A concrete failure with a date and a consequence.
- A single number that changes the scale of the problem.
- A visual that the audience thinks they understand, then a caption that reframes it.

## Closings that work

- Return to the opening image with new meaning.
- State the claim in one sentence and the condition under which it fails.
- Show the next decision, not a summary of everything.
- Name the risk and the first milestone.

## Decision rules

- One main claim per deck. Supporting claims are allowed, but they must serve the main one.
- Every slide's exit line must be writable. If it is not, the slide's job is unclear.
- Do not put the conclusion at the end only; plant it in the opening tension.
- Do not use a "problem / solution / features / team / thanks" template unless the content genuinely fits.
- A live demo is evidence only if it is rehearsed and has a fallback recording or static state.
- If the audience must approve something, the ask belongs before the appendix, not after the thanks.

## Output

```
ARC: research | engineering | product
BEATS:
  01 [quiet] job / evidence / tension / visual verb / exit line
  02 ...
TURNING POINT: slide N
PAUSE: slide N
CLOSE: decision or image
CUTS: slides removed for redundancy
```

## Quality bar

- Each slide has one job and one exit line.
- The arc contains a real tension, not a fake "challenge".
- The close returns to the opening and states a condition.
- Density alternates; no three consecutive slides share rhythm.
- The deck can be understood by reading only titles and exit lines.

## Anti-patterns

- Agenda, problem, solution, features, team, thanks, with no argument.
- A "market opportunity" slide before the product has earned attention.
- Three consecutive "three cards" slides.
- A conclusion that repeats the agenda.
- A demo that is described but never shown.
