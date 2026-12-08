# Performance and Audits

Performance is a delivery gate, not an impression. The budgets below are the
project contract from `references/frontend-engineering/performance-offline.md`
and `references/3d/catalog.md`; they are targets to measure, not results already
recorded for every deck.

## Budgets

| Metric | Target | Hard limit |
|---|---|---|
| Initial HTML+CSS+JS (gzip) | ≤ 300 KB | 600 KB |
| First contentful paint (local) | ≤ 1.0 s | 1.8 s |
| Slide transition | 60 fps | ≥ 45 fps |
| Slide enter JS work | ≤ 120 ms | 250 ms |
| Chart slide JS (gzip, lazy) | ≤ 250 KB | 400 KB |
| 3D model (gzip) | ≤ 3 MB | 6 MB |
| Total deck assets (gzip) | ≤ 8 MB | 15 MB |
| Memory after visiting all slides twice | stable | +20% growth |
| Draw calls (WebGL) | ≤ 12 | — |
| Triangles | ≤ 150 k hero, ≤ 60 k supporting | — |
| Textures | ≤ 8, ≤ 2048², ≤ 40 MB GPU | — |
| Device pixel ratio | ≤ 2 high, 1 low-quality (runtime cap) | 2 |
| Fonts on the critical path | ≤ 2 families, ≤ 4 files | 6 files |
| Long tasks during transitions | none > 200 ms | — |
| Lighthouse desktop performance | ≥ 85 (supplement, not a visual-quality proxy) | — |

## What the runtime already enforces

- `detectQuality()` returns `'low'` under reduced motion, `saveData`, ≤ 4 logical
  cores, or ≤ 4 GB device memory.
- `createStage` caps DPR at 2 (1) and lowers antialiasing on low quality.
- Scene counts drop on low quality (particle field 2200 → 900; dot sphere
  3200 → 1400), and reduced motion renders a static frame.
- Scenes stop on `document.hidden` and on `setActive(false)`; `dispose()` traverses
  geometries, materials and textures.
- Transitions are WAAPI on two layers; reduced motion skips them.
- Backgrounds follow the visual-engine contract (≤ 5 gradient layers) and remove
  animation under reduced motion.
- Fonts are bundled locally; assets are local; `base: './'` keeps the build
  portable.

## Shipped QA commands

| Command | What it measures | Evidence |
|---|---|---|
| `npm run check` | `tsc`, skill/file/frontmatter checks, asset manifests, style-atlas checks | Console; non-zero exit on failure |
| `npm run test` | Playwright smoke: slide rendering, keyboard, overview, notes, hash restore, landing, editorial | Playwright output |
| `npm run qa` | Starts Vite, screenshots every slide of scientific/robotics/product/journal/signals, records the canvas box, checks content outside canvas, clipped content, fonts, console errors, failed requests, overview/notes/keyboard | `qa/report.json`, `qa/interactions.json`, `qa/verdict.json`, `qa/screenshots/`, `qa/contact/` |
| `node scripts/shots.mjs all` | Per-slide screenshots + diagnostics for the five decks | `qa/report.json` |
| `node scripts/interact.mjs` | Interaction assertions for product, robotics, journal and signals | `qa/interactions.json` |
| `npm run perf` | Ready time, per-slide switch latency, FPS on canvas slides, heap, WebGL context count, mobile overflow, console/network | `qa/perf/<deck>.json`, `qa/perf/summary.json` |
| `npm run audit:deck` | Per-slide screenshots, duplicate hashes, background variance, clipped/soft overflow, zero-opacity content | `qa/deck-audit/<deck>.json`, `qa/deck-audit/summary.json` |
| `node scripts/inspect.mjs <url> <out>` | One screenshot + deck-ready, canvas box, overflow, font status | PNG + JSON on stdout |
| `node scripts/audit-visual.mjs --url <url> --name <work>` | Background/type/card/asset contract, responsive overflow, console/network | `qa/visual/<work>/audit.json` + screenshots |
| `npm run audit:assets` | Manifest schema, files, hashes, scores, licenses, one use | Console |
| `npm run build` | TypeScript + Vite production build | `dist/` |
| `npm run verify` | `check` + `test` + `build` | All of the above |

`npm run qa` does **not** measure frame rate, heap growth or long tasks. Its
verdict is structural: canvas fit, clipping, console/network, interactions. Do
not cite it as a performance pass.

The current `shots.mjs`/`qa.mjs` deck list covers scientific, robotics, product,
journal and signals. Journal and signals are also covered by `npm run perf` and
`npm run audit:deck`.

## Performance auditor and deck auditor

Both dedicated scripts are shipped. Run them with the dev server already
running; they never spawn Vite.

### `scripts/perf-audit.mjs` — shipped

- Loads a deck URL and records time to `.deck[data-ready="true"]`.
- Walks every slide, measures `go()` latency, waits for `data-animating="false"`,
  samples FPS for ~1.5 s on slides containing a canvas.
- Counts WebGL contexts created, reads `performance.memory` before/after the
  walk, emulates 390×844 and checks horizontal overflow, records console errors
  and failed requests.
- Emits `PASS` / `CONDITIONAL_PASS` / `FAIL` per deck to `qa/perf/<deck>.json`.
  Rubric: ready < 6000 ms, median switch < 1200 ms, 0 errors, 0 failed requests,
  mobile overflow ≤ 2 px. FPS is advisory (≥ 30 pass, 15–30 note, < 15 warn)
  because headless Chromium may use SwiftShader.

Recorded 2026-12-07 (Chromium 159 headless, darwin arm64, 1600×900):

| Deck | Ready | Median switch | FPS | WebGL contexts | Heap delta | Mobile overflow | Verdict |
|---|---:|---:|---:|---:|---:|---:|---|
| scientific | 569 ms | 707 ms | 60.4 | 3 | +4.5 MiB | 0 px | PASS |
| robotics | 871 ms | 706 ms | 60.2 | 12 | +9.1 MiB | 0 px | PASS |
| journal | 1381 ms | 795 ms | 56.7 | 12 | ~0 MiB | 0 px | PASS |
| signals | 364 ms | 597 ms | 60.6 | 8 | +0.6 MiB | 0 px | PASS |

All four decks: 0 console errors, 0 failed requests.

### `scripts/deck-audit.mjs` — shipped

- Captures every slide at 1600×900 after `data-animating="false"`.
- Flags exact duplicate screenshot hashes, counts distinct computed background
  values, detects text boxes whose scroll size exceeds the client box, checks
  whether the overflow is clipped, and flags visible content left at opacity 0.
- Emits `qa/deck-audit/<deck>.json`; `FAIL` on duplicates, clipped text,
  zero-opacity content or console errors; `CONDITIONAL_PASS` on non-clipped glyph
  overflow; `PASS` otherwise.

Recorded 2026-12-07: all four decks `CONDITIONAL_PASS` with 0 duplicate
screenshots, 0 clipped text, 0 zero-opacity elements and 0 console errors. The
conditional reasons are non-clipped glyph-bounding-box overflow (scientific 44,
robotics 31, journal 2, signals 9 warnings), typically 3–19 px of line-box bleed
on numerals and display type. Screenshot review found no content collision; the
warning remains visible in the evidence rather than being suppressed.

Neither script replaces the human visual review. A script can fail a work; it
cannot pass composition, hierarchy or reading path.

## Reading verdicts

Use only these five values:

| Verdict | Meaning |
|---|---|
| `PASS` | Verified with evidence at the stated scope |
| `CONDITIONAL_PASS` | Works, with named limitations |
| `FAIL` | Reproducible defect |
| `INSUFFICIENT_EVIDENCE` | Evidence exists but does not cover the claim |
| `NOT_RUN` | No execution; never report as pass |

How the shipped outputs read:

- `qa/verdict.json` — `PASS` only when `failures` is empty. `decorativeBleed`
  lists intentional off-canvas decoration (ghost numerals, oversized circles)
  that is clipped by the slide; it is a note, not a failure. Content outside the
  canvas or clipped text is a failure.
- `qa/report.json` — per deck/slide diagnostics (`outside`, `clipped`, `fonts`,
  `charts`, `buttons`, `textChars`). Use it to locate the slide, then look at the
  screenshot.
- `qa/interactions.json` — named assertions with observed values and `errors`.
- `qa/visual/<work>/audit.json` — declared vs rendered background/type systems,
  card rects, shape/grid counts, asset hashes, overflow at desktop/mobile.
- `audit-visual` exit codes: `0` = PASS or CONDITIONAL_PASS (also FAIL with
  `--warn-only`), `1` = FAIL, `2` = usage error.
- A deck's zero-console output is not a visual pass; review the contact sheet.

## WebGL performance checklist

- [ ] One WebGL stage per slide; no CSS animated field on the same slide.
- [ ] `setActive(false)` on leave and `dispose()` on slide dispose; listeners use
      `ctx.signal`.
- [ ] Under reduced motion the scene renders a static frame, not a loop.
- [ ] WebGL unavailable: `data-mode="fallback"`, no canvas, claim survives in
      text.
- [ ] DPR and particle counts follow `ctx.quality`; no manual overrides.
- [ ] All slides + all fragments visited twice; heap and `renderer.info.memory`
      return near baseline.
- [ ] Transition and scene FPS measured at 1600×900 and 1280×720; p95 frame time
      recorded.
- [ ] Print pass renders 3D as a static frame or omits it, with a caption.
- [ ] `npm run build` size and the 3D model size recorded against the budget.

## Evidence rules

- `NOT_RUN` is not `PASS`. A missing script, a skipped viewport or an unmeasured
  FPS is `NOT_RUN` / `INSUFFICIENT_EVIDENCE`, not an implied pass.
- Every performance claim names the device, browser, viewport and build.
- Fix the cause, not the threshold. A lowered budget is a recorded exception,
  not a pass.
- Keep raw evidence (`qa/`) with the release notes; do not replace it with a
  summary that drops failures.

See [`../frontend-engineering/performance-offline.md`](../frontend-engineering/performance-offline.md)
for the full budget rationale and offline checks, and
[`../qa/rubric.md`](../qa/rubric.md) for how performance scores inside the
100-point review.
