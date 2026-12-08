# QA Results

Recorded 2026-12-06; editorial report audit added 2026-12-07; V3 engine, deck audit and performance evidence added 2026-12-08. This file summarizes evidence produced by `npm run qa`, `npm run test`, `npm run audit:deck`, `npm run perf`, `check-assets` and `audit-visual`; raw deck captures stay in `qa/` (git-ignored), JSON verdicts and visual audit evidence are written under `qa/deck-audit/`, `qa/perf/` and `qa/visual/`.

## Verdict

**PASS** — with the limitations listed below. The four WebGL decks additionally carry a recorded `CONDITIONAL_PASS` from `deck-audit` for non-clipped glyph overflow (see “Deck audit”).

| Deck | Slides | Console errors | Failed requests | Content outside canvas | Clipped content | Fonts |
| --- | --- | --- | --- | --- | --- | --- |
| Scientific | 11 | 0 | 0 | 0 | 0 | loaded |
| Robotics | 11 | 0 | 0 | 0 | 0 | loaded |
| Product | 11 | 0 | 0 | 0 | 0 | loaded |
| Journal | 10 | 0 | 0 | 0 | 0 | loaded |
| Signals | 8 | 0 | 0 | 0 | 0 | loaded |

Method: Playwright Chromium, viewport 1600×900, `reducedMotion: 'reduce'`, each slide navigated through the deck API, screenshot taken after the transition settled. The runtime checked every text, image, chart, button and panel against the 1600×900 canvas and every `overflow: hidden` container for clipped content. 51 slides across 5 decks.

## Interactions

`scripts/interact.mjs` passed with `errors: []`:

| Deck | Assertion | Observed |
| --- | --- | --- |
| Product | Mode tab → MAP | map pane visible |
| Product | Mode tab → COMPOSE | compose pane visible |
| Product | Map filter `method` + search `记忆` | 2 nodes visible |
| Product | Annual pricing toggle | `$0 / $15 / $27` |
| Product | Select counter node | detail title “反例：熟悉度” |
| Product | Flow step 3 | stage `data-step="compose"` |
| Robotics | Select SAFETY node | detail title `SAFETY` |
| Robotics | Explode hardware | `92%` |
| Robotics | Toggle LiDAR | `aria-pressed="false"` |
| Robotics | Raise Kp slider | overshoot `36%` |
| Journal | Verdict button | `PASS`, `aria-pressed="true"` |
| Signals | Sampling-rate slider to 8 Hz | state `可重建`, readout `fmax = 3 Hz · 奈奎斯特 6 Hz8.0 Hz` |
| All | Overview opens | yes |
| All | Notes open | yes |

Navigation, steps/fragments (Space/Shift/End/Home), black screen, speaker notes, overview thumbnails, presenter sync and the WebGL fallback path are covered by the Playwright smoke suite (**18 tests passing** on 2026-12-08; journal steps, journal presenter, journal overview and fallback each have dedicated cases).

## Deck audit

`npm run audit:deck` (dev server running) captures every slide of the four WebGL decks, hashes screenshots, counts distinct backgrounds and flags text-box overflow and zero-opacity content. Recorded 2026-12-07:

- All four decks `CONDITIONAL_PASS`: 0 duplicate screenshots, 0 clipped text, 0 zero-opacity elements, 0 console errors.
- Conditional reasons: non-clipped glyph-bounding-box overflow — scientific 44, robotics 31, journal 2, signals 9 warnings, typically 3–19 px of line-box bleed on numerals and display type. Contact-sheet review found no content collision; the warnings stay visible in the evidence rather than being suppressed.

Evidence: `qa/deck-audit/<deck>.json`, per-slide captures under `qa/deck-audit/<deck>/` (git-ignored).

## Performance

`npm run perf` (dev server running) records ready time, `go()` latency, FPS, WebGL contexts, heap delta and mobile overflow. Recorded 2026-12-07 on Chromium 159 headless (darwin arm64): all four WebGL decks `PASS` — ready 364–1381 ms, median switch 597–795 ms, FPS advisory 56.7–60.6, 0 console errors, 0 failed requests, 0 px mobile overflow. Full table and rubric: `references/presentation-engine/performance.md`.

Evidence: `qa/perf/<deck>.json`, `qa/perf/summary.json`.

## Decorative bleed

Fifteen slides report a raw `scrollHeight`/`scrollWidth` larger than 1600×900. These are intentional decorative elements — ghost chapter numerals, oversized circles, off-canvas field blocks — that paint beyond the slide edge and are clipped by the slide bounds. None of them is content: the diagnostics found **0 elements outside the canvas** and **0 clipped text boxes** on those slides, and the contact sheets were reviewed visually.

Affected: scientific cover, problem, system, methods, profile, mechanism, model, conclusions, repro; robotics architecture; product close; journal cover, close; signals cover, frequency.

This distinction is encoded in `scripts/qa.mjs`: raw scroll extents are reported as “decorative bleed”, while content leaving the canvas or clipped by a container fails the gate.

## Print / PDF

- `?print=1` renders 11 pages at 1600×900 each.
- Browser print to PDF produced an 11-page, 1200×675 pt (16:9) document.
- Pages 1, 5 and 11 were rendered from the PDF and inspected: cover, ECharts data plate and reproducibility page all render; charts appear in the PDF.
- Print layout reuses the same `.deck-layer[data-slide]` context as the interactive deck, so per-slide art direction applies.
- 3D scenes are static or omitted in print; the PDF is a static archive, not an interactive artifact.

## Offline build

- `npm run build` passes.
- `dist/` served by `scripts/serve.mjs`; all requests stayed on `127.0.0.1`.
- 0 external requests, 0 console errors while loading the landing page and all decks.
- Fonts, preview images, charts and 3D bundles are local.

## Landing page

- 22 skills listed; 9 specification figures; preview tabs switch.
- No horizontal overflow at 1600, 1280, 820 and 390 px.
- 0 console errors; screenshots at desktop and mobile reviewed.
- `audit-visual` was also pointed at the landing page with `--warn-only`. Its report (`qa/visual/landing/audit.json`) is `FAIL`, but almost all gates are the Editorial Visual Engine *report/deck* contract (`data-artifact`, `[data-bg-system]`, `[data-card]`, `data-asset-id`, 16 px body floor) which a marketing page does not declare; the landing page is not a report or a deck, so those gates are **not applicable**, not product defects. Two observations were real and are recorded as such:
  - `PLATE 03 / PRODUCT` was 2.48:1 against the paper background — genuine low-contrast label. Fixed 2026-12-08 (`src/landing/landing.css`, `#7a5310`, 5.5:1).
  - 51/61 sampled text nodes below 16 px — these are mono stamps, kickers and captions (10–15.5 px) by design; only `.section-head__desc` (15.5 px, 4.75:1) sits in body-text territory and remains at its designed size.
- `qa/visual/landing-smoke/` is a stale run against a server that was not up (`ERR_CONNECTION_REFUSED`); treat it as NOT_RUN, not as evidence.

## Editorial report audit

`examples/editorial/` is a `report`, audited separately from the decks.

```bash
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
```

- `check-assets` — PASS: 1 manifest, 6 items, 12 checks (fields, files, sha256, unique hashes/sourceUrls/ids, scores ≥80 with relevance ≥24, licenses, one unique usage each, 6 references).
- `audit-visual` — PASS at 1440×1000 and 390×844: 11 faces, 3 background systems, 5 font-color systems, 10 cards, 6 image usages, 0 duplicate hashes/URLs, 0 horizontal overflow, 0 console errors.
- Extra viewport gate: 1440/1100/720/390 px all 0 horizontal overflow, 10 cards, 0 duplicate width×height pairs; timeline ArrowRight selects 1843 and updates the panel.
- `npm run check` 67/67 checks, `npm run test` 18/18 tests, `npm run build` emits `dist/examples/editorial/index.html`.

Evidence: `qa/visual/editorial/audit.json`, `qa/visual/editorial/desktop-full.png`, `qa/visual/editorial/desktop-hero.png`, `qa/visual/editorial/desktop-mid.png`, `qa/visual/editorial/desktop-footer.png`, `qa/visual/editorial/desktop-timeline.png`, `qa/visual/editorial/mobile-full.png`, `qa/visual/editorial/mobile-timeline.png`, plus the contact sheets `qa/visual/editorial/contact-desktop.jpg`, `contact-full.jpg` and `contact-mobile.jpg`.

## Limitations / not run

| Item | Status |
| --- | --- |
| Firefox / Safari rendering | NOT RUN |
| Dual-display presenter flow with a real projector | NOT RUN (window and BroadcastChannel wiring exist; page loads) |
| Automated overlap/occlusion detection | NOT RUN — overlap was checked by reviewing every slide screenshot/contact sheet |
| CJK font identity across OSes | CONDITIONAL — Latin faces are bundled; CJK uses system fallbacks |
| Print fidelity in real Chrome/Safari print dialogs | CONDITIONAL — Playwright PDF was verified; dialog margins/settings vary |
| Performance on low-end hardware | NOT RUN — no throttled CPU benchmark recorded; FPS is advisory under headless SwiftShader |
| Screen-reader pass | NOT RUN — keyboard/focus/ARIA reviewed in source and tests, no assistive-technology session |

## Reproduce

```bash
npm run check
npm run test
npm run qa                 # needs dev server
npm run audit:deck         # needs dev server; WebGL decks
npm run perf               # needs dev server; WebGL decks
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
npm run build
```

Evidence:

- `qa/screenshots/<deck>/<nn>-<slide>.png`
- `qa/contact/<deck>.png`
- `qa/report.json`
- `qa/interactions.json`
- `qa/verdict.json`
- `qa/deck-audit/<deck>.json`
- `qa/perf/<deck>.json`
