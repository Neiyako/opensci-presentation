# Contributing

Thanks for helping make presentation design less templated and more honest.

## Before you start

- Read `SKILL.md` and `skills/presentation-director/SKILL.md`.
- Read `references/design-principles/anti-template.md` and `references/qa/rubric.md`.
- Check open issues; for a large change, describe the approach first.

## Set up

```bash
npm install
npm run dev
npm run check
npm run test
```

Visual QA needs a local server and Chromium:

```bash
npx playwright install chromium
npm run qa
```

## What we accept

- New reference entries with a clear use case, a falsifiable rule, and a visual example where relevant.
- New skills that answer a real question not already covered by the routing table.
- Runtime fixes: lifecycle leaks, canvas scaling, navigation, print, presenter, offline build.
- Accessibility improvements with evidence.
- New example slides that demonstrate a distinct composition, not another card grid.
- Documentation corrections.

## What we reject

- Fabricated data, invented citations, or placeholder content presented as real.
- Commercial copyrighted fonts, images, icons or 3D assets without a compatible license.
- A new skill that duplicates an existing one.
- Visual "improvements" that make every deck look the same.
- Animations applied to every element by default.
- A pull request that claims visual quality without screenshots or a QA run.
- Remote CDN dependencies in the runtime.

## Content rules

1. **Evidence first.** Every quantitative claim needs a source, a sample size, or an explicit “assumed / synthetic” label.
2. **States are named.** Measured, simulated, designed, assumed, missing. Do not blur them.
3. **Synthetic data is labelled in the artifact**, not only in the source file.
4. **Licenses are recorded** in `docs/attributions.md` and next to the asset.
5. **No placeholder prose.** “TBD”, “lorem ipsum” and empty panels are not allowed in examples.

## Code style

- TypeScript strict; `npm run check` must pass.
- No framework added for a single feature. The runtime stays small and direct.
- Use the existing `h()` / `svg()` helpers; do not build SVG with HTML strings.
- Dispose charts, renderers, geometries, materials, observers and RAF loops on slide leave.
- Use `ctx.signal` for listeners that outlive a render.
- Keep the fixed 1600×900 canvas. Do not add responsive reflow to slides.

## Adding a skill

1. Create `skills/<name>/SKILL.md`.
2. Add frontmatter:

```yaml
---
name: <name>
description: One or two sentences: what it does, when to use it, triggers, and what it is not for.
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---
```

3. Include: role, process or patterns, decision rules, QA checks, output format, anti-patterns.
4. Add it to the routing table in `SKILL.md`, the skills index, and the landing page list.
5. Run `npm run check`; the project check validates the frontmatter and count.

## Adding a reference entry

- Follow the existing file structure: number, when to use, rules, example or recipe, failure modes.
- Keep entries short enough to load on demand.
- If you add a catalogue entry, update the count in `scripts/check-project.mjs` only if the published number changes.

## Adding an example slide

- Give it a job sentence and a dominant composition.
- Use real DOM, real chart/3D code, real interactions.
- Add speaker notes and an overview label.
- Capture it with `npm run qa` and look at the PNG before opening the PR.
- No slide may exceed the 1600×900 canvas or hide content behind an interaction.

## Pull request checklist

- [ ] `npm run check` passes
- [ ] `npm run test` passes
- [ ] `npm run qa` verdict is PASS, or limitations are stated
- [ ] Screenshots of changed slides are attached
- [ ] New assets have a recorded license
- [ ] Synthetic data is labelled
- [ ] No console errors, failed requests or clipped text
- [ ] Reduced-motion path still shows the final state
- [ ] Keyboard access works for new controls
- [ ] `SKILL.md` / docs updated if routing or counts changed

## Commit messages

Use a short imperative subject, then a body explaining the why:

```
fix(robotics): keep the timing chart inside the slide

The 200 ms budget annotation pushed the source line past 900px.
Shorten the rule copy and move the deadline block above the foot.
```

## License

By contributing, you agree that your contribution is licensed under the MIT License, and that any asset you add can be redistributed under its stated license.
