# QA Results

Last full run: 2026-12-09, covering the release-polish build (bilingual landing, gallery, motion sampler, SEO files, deployment checks). Raw captures stay in `qa/` (git-ignored); JSON verdicts and audit evidence live under `qa/deck-audit/`, `qa/perf/`, `qa/visual/` and `qa/release-audit/`.

## Verdict

**PASS** — with the limitations listed below. The five audited decks carry a recorded `CONDITIONAL_PASS` from `deck-audit` for non-clipped soft text overflow (see “Deck audit”).

### Release gate (2026-12-09)

| Command | Result |
| --- | --- |
| `npm run check` | PASS — TypeScript, project structure, 17 SEO checks, 2 asset manifests, style-atlas integrity, ACQAS self-test 14/14 |
| `npm run test` | PASS — 24/24 Playwright tests |
| `npm run qa` | PASS — 6 decks, 62 slides, 0 console errors, 0 failed requests, 0 content overflow |
| `npm run audit:assets` | PASS |
| `npm run build` | PASS — static output in `dist/` |
| `node scripts/check-links.mjs` | PASS — 13 built pages, 407 local links, 10 sitemap URLs, 0 development hosts |

## Deck QA

| Deck | Slides | Console errors | Failed requests | Content outside canvas | Clipped content | Fonts |
| --- | --- | --- | --- | --- | --- | --- |
| Scientific | 11 | 0 | 0 | 0 | 0 | loaded |
| Robotics | 12 | 0 | 0 | 0 | 0 | loaded |
| East China | 10 | 0 | 0 | 0 | 0 | loaded |
| Product | 11 | 0 | 0 | 0 | 0 | loaded |
| Journal | 10 | 0 | 0 | 0 | 0 | loaded |
| Signals | 8 | 0 | 0 | 0 | 0 | loaded |

Method: Playwright Chromium, viewport 1600×900, `reducedMotion: 'reduce'`, each slide navigated through the deck API, screenshot taken after the transition settled. The runtime checked every text, image, chart, button and panel against the 1600×900 canvas and every `overflow: hidden` container for clipped content. 62 slides across 6 decks.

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

Navigation, fragments (Space/Shift/End/Home), black screen, speaker notes, overview thumbnails, presenter sync, the WebGL fallback, the engine sampler, the English landing page and the mobile menu are covered by the Playwright suite (**24 tests passing** on 2026-12-09).

## Deck audit

`npm run audit:deck` (dev server running) captures every slide of the five WebGL decks, hashes screenshots, counts distinct backgrounds and flags text-box overflow and zero-opacity content. Latest evidence: 2026-12-08–09.

- All five decks `CONDITIONAL_PASS`: 0 duplicate screenshots, 0 clipped text, 0 zero-opacity elements, 0 console errors.
- Conditional reasons: non-clipped glyph-bounding-box overflow — scientific 44, robotics 50, east-climate 18, signals 9, journal 2 warnings, typically a few pixels of line-box bleed on numerals and display type. Contact-sheet review found no content collision; the warnings stay visible in the evidence rather than being suppressed.

Evidence: `qa/deck-audit/<deck>.json`, per-slide captures under `qa/deck-audit/<deck>/` (git-ignored).

## Performance

`npm run perf` (dev server running) records ready time, `go()` latency, FPS, WebGL contexts, heap delta and mobile overflow. Latest run on Chromium 159 headless (darwin arm64):

| Deck | Verdict | Ready ms | Median switch ms | FPS (advisory) | WebGL contexts |
| --- | --- | --- | --- | --- | --- |
| scientific | PASS | 340 | 715.3 | 60.4 | 3 |
| robotics | PASS | 1235 | 781.8 | 60.0 | 12 |
| journal | PASS | 1261 | 775.9 | 39.6 | 12 |
| signals | PASS | 527 | 596.8 | 60.8 | 8 |
| east-climate | PASS | 272 | 818.7 | 38.0 | 0 |

All five: 0 console errors, 0 failed requests, 0 px mobile overflow. FPS is advisory under headless SwiftShader. Full table and rubric: `references/presentation-engine/performance.md`. Evidence: `qa/perf/<deck>.json`, `qa/perf/summary.json`.

## Production build audit

The built site was served from `dist/` on `127.0.0.1:4173` and every public route was loaded at 1440×1000 and 390×844 with `reducedMotion: 'reduce'`:

- 22 route/viewport runs (11 routes × 2 viewports), all HTTP 200.
- 0 console errors, 0 page errors, 0 failed requests, 0 horizontal overflow.
- Routes: `/`, `/en/`, `/gallery.html`, all seven examples (`scientific`, `robotics`, `product`, `journal`, `signals`, `editorial`, `east-climate`) and `/404.html`.
- Titles are unique per page; the built pages are 13 HTML files (including `presenter.html`), the sitemap lists the 10 indexable URLs.
- Screenshots: `qa/release-audit/prod/*.png` (desktop, mobile, full-page landing and gallery). Landing, English landing, gallery, editorial, robotics and climate screenshots were reviewed visually.

The `404.html` file returns 200 when requested directly as a static file; mapping unknown paths to it is a server concern. The nginx configuration change is applied during deployment (see the release report).

## SEO and metadata

`npm run check` includes `scripts/check-seo.mjs`, which validates the source pages before build:

- 10 indexable pages with unique `<title>` and meta description, absolute canonical URLs and Open Graph/Twitter cards.
- `/` and `/en/` declare reciprocal `hreflang` (`zh-CN`, `en`, `x-default`).
- JSON-LD `@graph` on both landing pages (Organization, WebSite, SoftwareApplication), `CollectionPage` on the gallery, `CreativeWork` on each example.
- `robots.txt`, `sitemap.xml` (10 canonical URLs), `manifest.webmanifest`, branded `404.html`, 1200×630 OG image and favicon set exist in `public/` and in `dist/`.
- No canonical or asset attribute points at a development host; `scripts/check-links.mjs` confirms 407 local links resolve after build.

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
- 0 external requests, 0 console errors while loading the landing pages, gallery and all decks.
- Fonts, preview images, charts and 3D bundles are local.

## Landing page

- Editorial landing at `/` and `/en/`: hero, case index, engine sampler, skills, evidence, start and footer.
- The motion sampler starts only when visible, pauses off-screen, exposes a pause control and a quality-tier select, and reports its state; reduced-motion loads the static frame.
- No horizontal overflow at 1440 and 390 px on either language page; the English headline and hand annotation have dedicated responsive rules.
- The older `audit-visual` landing run predates the redesigned landing page and its report (`qa/visual/landing/audit.json`) is **NOT_RUN** for the current design; the editorial report audit below remains valid.
- The former low-contrast `PLATE 03 / PRODUCT` label was fixed on 2026-12-08 (`src/landing/landing.css`, `#7a5310`, 5.5:1).

## Editorial report audit

`examples/editorial/` is a `report`, audited separately from the decks.

```bash
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
```

- `check-assets` — PASS: 1 manifest, 6 items, 12 checks (fields, files, sha256, unique hashes/sourceUrls/ids, scores ≥80 with relevance ≥24, licenses, one unique usage each, 6 references).
- `audit-visual` — PASS at 1440×1000 and 390×844: 11 faces, 3 background systems, 5 font-color systems, 10 cards, 6 image usages, 0 duplicate hashes/URLs, 0 horizontal overflow, 0 console errors.
- Extra viewport gate: 1440/1100/720/390 px all 0 horizontal overflow, 10 cards, 0 duplicate width×height pairs; timeline ArrowRight selects 1843 and updates the panel.
- `npm run build` emits `dist/examples/editorial/index.html`.

Evidence: `qa/visual/editorial/audit.json`, desktop/mobile captures and contact sheets under `qa/visual/editorial/`.

## ACQAS evidence

`acqas selftest` passes 14/14. The pressure-test harness rebuilds briefs for scientific, robotics and east-climate and sends them through the ACQAS gate:

| Work | Deck audit | Motion | Interaction / presenter / fragments | Performance | Gate |
| --- | --- | --- | --- | --- | --- |
| scientific | CONDITIONAL_PASS, 11 slides, 0 clipped, 0 duplicates | PASS, idle/step/interaction deltas, pause + reduced motion | 28 / 5 / 13 checks PASS (12 keyboard activations) | PASS, 3 WebGL contexts | PASSED WITH LIMITATIONS |
| robotics | CONDITIONAL_PASS, 12 slides, 0 clipped, 0 duplicates | PASS, ambient + pause + teardown | 49 checks: 47 PASS, 2 CONDITIONAL_PASS (default-state controls) / 5 / 13 PASS | PASS, 12 WebGL contexts | BLOCKED (R003) |
| east-climate | CONDITIONAL_PASS, 10 slides, 8/8 fonts, 33 cards, 0 duplicates | PASS after binding CSS drift to `[data-motion="off"]` | 2 checks: 1 PASS, 1 NOT_APPLICABLE (no data controls promised) / 5 / 16 PASS | PASS, 0 WebGL | PASSED WITH LIMITATIONS |

The manifests are marked `simulated-pressure-test` and live under `qa/acqas/pressure-test/`. Robotics is **BLOCKED** because R003's 3D perception/SLAM/planning requirement is unmet (Canvas2D); the harness keeps the requirement rather than rewording it. Open audit gaps remain tracked in `references/acqas/audit-2026-12.md`.

## Limitations / not run

| Item | Status |
| --- | --- |
| Firefox / Safari rendering | NOT RUN |
| Dual-display presenter flow with a real projector | NOT RUN (window and BroadcastChannel wiring exist; page loads) |
| Automated overlap/occlusion detection | NOT RUN — overlap was checked by reviewing slide screenshots/contact sheets |
| CJK font identity across OSes | CONDITIONAL — Latin faces are bundled; CJK uses system fallbacks |
| Print fidelity in real Chrome/Safari print dialogs | CONDITIONAL — Playwright PDF was verified; dialog margins/settings vary |
| Performance on low-end hardware | NOT RUN — no throttled CPU benchmark recorded; FPS is advisory under headless SwiftShader |
| Screen-reader pass | NOT RUN — keyboard/focus/ARIA reviewed in source and tests, no assistive-technology session |
| Live-domain verification after deployment | Recorded separately in the release report; not part of the local PASS above |
| External link availability | NOT RUN — local link integrity is covered, third-party URLs are not polled by the gate |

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
node scripts/check-links.mjs
```

Evidence:

- `qa/screenshots/<deck>/<nn>-<slide>.png`
- `qa/contact/<deck>.png`
- `qa/report.json`
- `qa/interactions.json`
- `qa/verdict.json`
- `qa/deck-audit/<deck>.json`
- `qa/perf/<deck>.json`
- `qa/visual/editorial/audit.json`
- `qa/release-audit/prod/*.png`
