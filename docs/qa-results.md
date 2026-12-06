# QA Results

Recorded 2026-12-06. This file summarizes evidence produced by `npm run qa` and `npm run test`; raw screenshots and JSON stay in `qa/` (git-ignored).

## Verdict

**PASS** — with the limitations listed below.

| Deck | Slides | Console errors | Failed requests | Content outside canvas | Clipped content | Fonts |
| --- | --- | --- | --- | --- | --- | --- |
| Scientific | 11 | 0 | 0 | 0 | 0 | loaded |
| Robotics | 11 | 0 | 0 | 0 | 0 | loaded |
| Product | 11 | 0 | 0 | 0 | 0 | loaded |

Method: Playwright Chromium, viewport 1600×900, `reducedMotion: 'reduce'`, each slide navigated through the deck API, screenshot taken after the transition settled. The runtime checked every text, image, chart, button and panel against the 1600×900 canvas and every `overflow: hidden` container for clipped content.

## Interactions

`scripts/interact.mjs` passed 12 assertions with `errors: []`:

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
| All | Overview opens | yes |
| All | Notes open | yes |

Navigation, overview, notes, hash restore and slide rendering are also covered by the Playwright smoke suite (8 tests passing).

## Decorative bleed

Eleven slides report a raw `scrollHeight`/`scrollWidth` larger than 1600×900. These are intentional decorative elements — ghost chapter numerals, oversized circles, off-canvas field blocks — that paint beyond the slide edge and are clipped by the slide bounds. None of them is content: the diagnostics found **0 elements outside the canvas** and **0 clipped text boxes** on those slides, and the contact sheets were reviewed visually.

Affected: scientific cover, problem, system, methods, profile, mechanism, model, conclusions, repro; robotics architecture; product close.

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
- 0 external requests, 0 console errors while loading the landing page and all three decks.
- Fonts, preview images, charts and 3D bundles are local.

## Landing page

- 21 skills listed; 9 specification figures; preview tabs switch.
- No horizontal overflow at 1600, 1280, 820 and 390 px.
- 0 console errors; screenshots at desktop and mobile reviewed.

## Limitations / not run

| Item | Status |
| --- | --- |
| Firefox / Safari rendering | NOT RUN |
| Dual-display presenter flow with a real projector | NOT RUN (window and BroadcastChannel wiring exist; page loads) |
| Automated overlap/occlusion detection | NOT RUN — overlap was checked by reviewing every slide screenshot/contact sheet |
| CJK font identity across OSes | CONDITIONAL — Latin faces are bundled; CJK uses system fallbacks |
| Print fidelity in real Chrome/Safari print dialogs | CONDITIONAL — Playwright PDF was verified; dialog margins/settings vary |
| Performance on low-end hardware | NOT RUN — no throttled CPU benchmark recorded |
| Screen-reader pass | NOT RUN — keyboard/focus/ARIA reviewed in source and tests, no assistive-technology session |

## Reproduce

```bash
npm run check
npm run test
npm run qa
npm run build
```

Evidence:

- `qa/screenshots/<deck>/<nn>-<slide>.png`
- `qa/contact/<deck>.png`
- `qa/report.json`
- `qa/interactions.json`
- `qa/verdict.json`
