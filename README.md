# OpenSci Presentation

**An open-source, AI-native presentation and editorial design system for research, engineering and product narratives.**

[中文说明](README.zh-CN.md) · [Install](docs/install.md) · [Usage](docs/usage.md) · [Skills](docs/skills-index.md) · [QA](docs/qa-results.md)

![OpenSci Presentation landing page](assets/previews/landing.webp)

OpenSci Presentation is not a prettier slide template. It is a working pipeline that starts from the claim and the evidence, chooses a visual world that belongs to the content, and then builds the artifact as a real frontend: a fixed 1600×900 canvas or a responsive scroll document, purposeful motion, working interactions, offline build, and browser-verified output.

It ships as an Agent Skill (one main skill + 21 sub-skills) and as a runnable Vite project with three benchmark decks, two additional decks and one responsive editorial report.

## What is in the box

- **22 skills** — a director that sequences the work, plus specialists for content analysis, storytelling, art direction, style selection and rotation, design language, typography, color, layout, scientific visualization, diagrams, 3D, infographics, assets, motion, interaction, navigation, frontend engineering, accessibility, visual QA and delivery.
- **A reference library** — 15 visual style families plus 30 compact style recipes (70/22/8 palettes, English prompt words, fusion pairs and a rotation playbook), 30 layout patterns, 20 palettes, 15 multilingual font pairings, 20 chart cases, 25 motion patterns, 25 interaction patterns, 12 diagram structures, 10 3D patterns, plus QA rubrics, engineering notes, the Editorial Visual Engine and the V3 Presentation Engine. Loaded on demand, not pasted into context.
- **A V3 deck runtime** — fixed canvas with fit-to-window scaling, speaker-driven fragments, layer transitions, slide lifecycle and resource disposal, overview thumbnails, speaker notes, timer, presenter sync, hash routing, black screen, fullscreen HUD auto-hide and print/PDF mode.
- **Scene and interaction libraries** — six Three.js scenes (particle field, shader background, wire object, data sculpture, dot sphere, network field) with quality caps, reduced-motion frames, CSS fallback and disposal; nine keyboard-operable components (tabs, disclosure, reveal answer, range, compare, hotspots, lightbox, stepper, timeline).
- **Motion Design Engine (V5)** — one orchestrator clock, three quality tiers, six particle modes, SVG/network/radar line engines, nine ambient backgrounds, CJK-aware kinetic type, scroll motion, cinematic transitions and fifteen runnable demos at `gallery.html`; verify with `npm run motion:audit`.
- **An editorial visual engine** — a shared contract and audit tooling for 2–3 background systems, 5–15 typefaces, 3–5 font-color systems, content-driven card variance and one-use licensed assets. It runs in two artifact modes: fixed-canvas decks and responsive reports.
- **Six runnable entries** — every slide is real DOM, every chart and 3D scene is real code, every interaction works.

## The three benchmarks

| | Deck | Direction | What it proves |
| --- | --- | --- | --- |
| **A** | *Microplastics at the tidal margin* (research) | Scientific journal × field notebook; paper, teal, ochre, vermillion | Error bars, log axes, linked panels, residual diagnostics, honest synthetic-data labels |
| **B** | *ORCA-1 inspection robot* (engineering) | Technical blueprint × cinematic engineering; navy/cream acts, cyan/amber | Procedural Three.js rover, exploded assembly, FOV toggles, SLAM grid, PID slider, timing budget |
| **C** | *A deck is not a template* (system demo) | Soft-gradient journal plate with live 3D; Nature/Science/Lancet/NEJM/Cell palettes | Fragments, presenter notes, shader field, data plate, runtime walkthrough |

### Additional decks

- *Signals & Systems — one world, six notations* (`examples/signals/`) — a course talk whose six visual languages are the argument; Three.js wave fields and custom scene code.
- *Aperture spatial knowledge workbench* (`examples/product/`) — the product narrative: 3D aperture cover, interactive knowledge graph, README/MAP/COMPOSE demo, pricing toggle, 2×2 map. It does not use the V3 fragment library.

Each entry has its own art direction, type voices, palette and motion grammar. The shared engine is the only common skin.

### Preview

| Scientific | Robotics | Product (additional) |
| --- | --- | --- |
| ![Scientific data plate](assets/previews/scientific-data.webp) | ![Robotics exploded hardware](assets/previews/robotics-hardware.webp) | ![Product knowledge graph](assets/previews/product-insight.webp) |

| Journal (additional) | Signals (additional) |
| --- | --- |
| ![Journal cover](assets/previews/journal-cover.webp) | ![Signals frequency](assets/previews/signals-frequency.webp) |

## The editorial report

`examples/editorial/` is not a deck. It is a responsive, scrollable visual essay — *图像的证词 (The Testimony of Images)* — and the first artifact built in `report` mode: desktop and phone layouts are both first-class, with no fixed canvas and no mobile exception.

It declares its composition on the root element: three background systems, five font-color systems and the actual family count. The build computes 11 font families in 5 font-color systems across 10 cards and six archival plates, with the Latin faces bundled and three macOS CJK faces as system fallbacks; each plate is used once and recorded in `examples/editorial/assets.manifest.json` with source, license, sha256 hash and score. The browser audit passes at 1440×1000 and 390×844 with zero duplicate cards, zero horizontal overflow and zero console errors.

Read the engine contract in [`references/visual-engine/README.md`](references/visual-engine/README.md) and the worked build notes in [`examples/editorial/DESIGN-NOTES.md`](examples/editorial/DESIGN-NOTES.md).

## Quick start

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` for the landing page, or go directly to:

- `http://127.0.0.1:5173/examples/scientific/`
- `http://127.0.0.1:5173/examples/robotics/`
- `http://127.0.0.1:5173/examples/journal/`
- `http://127.0.0.1:5173/examples/signals/`
- `http://127.0.0.1:5173/examples/product/`
- `http://127.0.0.1:5173/examples/editorial/`

Build and verify:

```bash
npm run check         # TypeScript + skill/frontmatter/catalogue/placeholder checks
npm run test          # Playwright smoke suite (five decks, landing, editorial)
npm run qa            # per-slide screenshots, overflow, console/network, interactions
npm run audit:assets  # static asset-manifest validation across the examples
npm run audit:visual  # browser audit of the editorial report (dev server running)
npm run build         # static output in dist/
```

For a WebGL deck, run `npm run perf` and `npm run audit:deck` with the dev server running. Evidence lands in `qa/perf/` and `qa/deck-audit/`; see `references/presentation-engine/performance.md` for the verdict rubric.

Install as an Agent Skill:

```bash
npm run install:skills
```

## Presenting

| Key | Action |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | next fragment, then next slide |
| ← / ↑ / Backspace / PageUp | previous fragment, then previous slide |
| Shift + → / Shift + ← | skip fragments and change slide |
| Home / End | first / last |
| G / O | overview |
| N / S | speaker notes |
| P | presenter window |
| F | fullscreen |
| H | toggle HUD while presenting |
| B | black screen |
| T | timer |
| ? | shortcut help |
| Esc | exit black / close overlay |

Append `?print=1` to any deck URL for a printable 16:9 sequence; fragments print in their final state. Use the browser's “Save as PDF” — the export is the browser's print output, not a fabricated vector document.

## Offline

The build uses relative asset paths and bundles every Latin font. CJK falls back to the platform's system faces. There are no API calls, CDN fonts or remote images at runtime. Build once and serve `dist/` with any static server:

```bash
npm run serve
```

## Project structure

```
SKILL.md                  main skill: routing + hard rules
skills/                   21 sub-skills
references/               visual styles, layouts, palettes, charts, QA, visual-engine, presentation-engine…
design-system/            tokens, fonts, color themes, materials, grids, backgrounds, cards
engine/src/               deck runtime, steps, presenter, scenes, interactions, charts, 3D
examples/                 benchmark decks, additional decks, a responsive report
assets/previews/          WebP stills used by the landing page
scripts/                  QA capture, interaction tests, checks, audits, installer
tests/                    Playwright smoke suite
docs/                     install, usage, skills, architecture, QA, credits
```

## Honesty rules

- Synthetic and demo data are labelled in every deck and every `data.ts`.
- Measured, simulated, designed, assumed and missing evidence are different states and are named as such.
- A slide that has not been visually reviewed is not called done.
- A failing check is reported as `FAIL` or `NOT_RUN`, never averaged away.
- Every asset is used once; its source, license, sha256 hash and score are recorded in the work's manifest.
- V3 evidence (2026-12-07): the Playwright suite passes; the performance audit is PASS for scientific, robotics, journal and signals (0 console errors, 0 failed requests, 0 mobile overflow); the deck audit is CONDITIONAL_PASS with 0 clipped text, 0 duplicate screenshots and only non-clipped glyph-bounding-box warnings. Composition, hierarchy and reading path remain human gates.
- No commercial copyrighted assets are bundled. See [attributions](docs/attributions.md).

## Documentation

- [Install and deploy](docs/install.md)
- [Usage guide](docs/usage.md)
- [Skills index](docs/skills-index.md)
- [Architecture](docs/architecture.md)
- [Presentation Engine reference](references/presentation-engine/README.md)
- [QA results](docs/qa-results.md)
- [Licenses and attributions](docs/attributions.md)

中文文档：[安装](docs/zh-CN/install.md) · [使用](docs/zh-CN/usage.md) · [技能](docs/zh-CN/skills-index.md) · [架构](docs/zh-CN/architecture.md) · [验收](docs/zh-CN/qa-results.md) · [许可](docs/zh-CN/attributions.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Contributions must keep the evidence and licensing rules; a visually attractive slide that fabricates data will not be merged.

## License

MIT. See [LICENSE](LICENSE).
