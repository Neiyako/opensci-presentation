---
name: visual-qa
description: Runs real browser-based visual QA on deck and report artifacts, capturing desktop and mobile screenshots, running the Editorial Visual Engine audits, checking console and network failures, overflow, interactions, print, and offline delivery, and producing evidence. Use before claiming a work is done. Triggers: "验收", "截图检查", "visual QA", "浏览器测试", "overflow", "Playwright", "screenshot", "console error", "能不能交付". Not for composing pages (use layout-engine) or writing the runtime (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.1.0"
---

# Visual QA

## Role

Visual quality can only be judged by looking. Code checks, type checks, and optimistic reports do not prove a page is readable. QA produces evidence: screenshots, audit JSON, console logs, interaction results, and a verdict.

The Editorial Visual Engine gates are binding (`references/visual-engine/README.md` §6, `references/visual-engine/generation-workflow.md` §3–6). A script can fail a work but cannot pass one alone; relevance, style consistency, focal hierarchy, reading path, and anti-template judgment stay human.

## Verdict scale

- PASS — all checks ran and passed.
- CONDITIONAL_PASS — all blockers pass with named, non-core limitations.
- FAIL — any hard gate failed.
- INSUFFICIENT_EVIDENCE — the evidence does not cover the claim.
- NOT_RUN — not attempted. Never report as PASS.

## Artifact modes and setup

- Playwright with Chromium.
- **deck**: viewport 1600×900 plus 1280×720; mobile is the whole canvas scaled; screenshot every slide.
- **report**: desktop 1440×1000 plus mobile 390×844; both are audited; full-page desktop and mobile captures; the 390 px reflow is mandatory.
- `reducedMotion: 'reduce'` for the default capture; separately test motion enabled.
- Disable animations that block capture, never content.
- Wait for `document.fonts.ready`, images, and charts before measuring.
- Keep individual PNGs and contact sheets; audit JSON is evidence, not decoration.

## Automated visual-engine audit

Run both scripts on the built artifact and keep their output.

Static manifest audit:

```bash
node scripts/check-assets.mjs --work <work-dir>
node scripts/check-assets.mjs --all
```

The script validates manifest structure and the Visual Style Profile, required fields, vendored files, `sha256` hashes, id/sourceUrl/hash uniqueness, score totals (≥80) and relevance (≥24), the license allowlist, unique `usage.location`, `approvedReuse` integrity, and exactly-once `data-asset-id` references. Exit 1 is a hard failure. `--fix-hashes` is not a QA shortcut; investigate the drift first.

Browser audit:

```bash
node scripts/audit-visual.mjs --url <url> --name <work> --require-manifest <manifest>
```

Defaults: desktop 1440×1000, mobile 390×844, output `qa/visual/`. It writes `audit.json`, `desktop-full.png`, `desktop-hero/mid/footer.png`, and `mobile-full.png` under `qa/visual/<name>/`. Exit 0 is PASS or CONDITIONAL_PASS, 1 is FAIL, 2 is a usage error. `--warn-only` leaves a FAIL in `audit.json`; never use it to declare PASS.

Read the JSON and report these measured values:

- **Root declarations**: `data-artifact` is `deck` or `report`; `data-bg-systems`, `data-type-systems`, and `data-font-count` are present.
- **Backgrounds**: exactly 2–3 distinct `data-bg-system` ids; declared set equals rendered set; every section has ≥2 gradient layers or a gradient plus a non-none filter.
- **Fonts**: 5–15 distinct rendered families; `data-font-count` equals the detected count; 0 font entries in error state.
- **Type systems**: 3–5 distinct `data-type-system` ids; declared set equals used set.
- **Cards**: 0 duplicate desktop width×height rects without `data-card-repeat`; at 390 px, 0 adjacent card pairs sharing a rect; ≥2 `data-grid` structures; ≥3 `data-shape` variants; ≥1 `data-span`/`data-overlap`; 1 focal + 2–4 secondary cards checked from metrics and screenshots.
- **Assets**: 0 duplicate URL/hash pairs; 0 broken visible images; 0 rendered assets missing `data-asset-id`; 0 images below 1× display resolution.
- **Mobile (report)**: 0 horizontal overflow at 390 px (`scrollWidth ≤ clientWidth+1`); 0 clipped key headings.
- **Runtime**: 0 console errors, 0 page errors, 0 failed local requests at both viewports.

## Hard gates

A work fails if any of these is true:

1. `check-assets.mjs` exits non-zero or any manifest check FAILs.
2. `audit-visual.mjs` returns FAIL, or `audit.json` is missing for a claimed PASS.
3. Background systems are outside 2–3, declared ≠ rendered, or a section lacks depth material.
4. Rendered families are outside 5–15, `data-font-count` mismatches, or type systems are outside 3–5 / declared ≠ used.
5. Any duplicate desktop card width×height rect without `data-card-repeat` (at 390 px: any adjacent pair sharing a rect); fewer than 2 grids; fewer than 3 shapes; no span/overlap.
6. Focal/secondary hierarchy is ambiguous (two cards within 10% area) or outside 1 + 2–4.
7. Duplicate assets, broken loads, missing `data-asset-id`, or an asset below 1× resolution.
8. Report mode overflows horizontally at 390 px or clips text.
9. Console error, uncaught page error, or failed local request on any page or viewport.
10. A missing font, image, or icon that produces a visible fallback or broken box.
11. Text clipped or overflowing its slide canvas; overlapping title, body, chart, or footer that hides content.
12. A key interaction is unusable or throws; keyboard navigation does not reach every slide.
13. Fabricated or placeholder content presented as real.
14. Core content requires a network connection; reduced motion breaks the final state.

An average score never overrides a failed gate.

## Capture protocol — two rounds

**Round 1 — baseline**

1. Build and serve the artifact; open it in Chromium.
2. Run `check-assets.mjs` and record the manifest verdict.
3. Run `audit-visual.mjs` at desktop and mobile; open `audit.json`.
4. Capture every deck slide at 1600×900 (plus 1280×720 sample) or every report view at desktop and 390 px; build a contact sheet for review.
5. Run the overflow, interaction, motion, reduced-motion, print, and offline checks.
6. Rank defects blocker → major → minor and fix blockers and majors only before round 2.

**Round 2 — verification**

7. Rebuild; rerun both scripts; recapture every changed page at both viewports.
8. Compare against round 1; rescore every changed gate with fresh evidence; confirm no passing gate regressed; record final verdicts.

Fewer than two rounds is not a pass. Stale screenshots or a stale `audit.json` do not count as evidence.

## Overflow check

For each deck slide:

- `scrollWidth > clientWidth` or `scrollHeight > clientHeight` on the slide.
- Any element whose bounding box extends outside the 1600×900 canvas.
- Any text element with `scrollWidth > clientWidth + 1`.
- Any element with `overflow: hidden` that actually clips text.
- Any absolutely positioned label overlapping another label or a chart.

For each report view at 390 px:

- Document `scrollWidth > clientWidth + 1`.
- Any element extending past the viewport edge.
- Any card hidden rather than stacked.
- Key headings clipped by `overflow: hidden`.

Report element selectors and text snippets, not just counts.

## Interaction check

For each interactive page:

- Default state is visible and readable.
- Click the primary control; assert the expected text or state change.
- Keyboard: Tab reaches the control; Enter/Space activates it.
- Empty state: filter/search with no results shows a message.
- Recovery: reset or clear works.
- Leave and return: the page returns to a sane state without errors.
- Rapid clicks do not throw or leave stale state.

## Motion check

- With motion enabled: transitions complete, no layout shift, no scrollbar appearing.
- With `prefers-reduced-motion: reduce`: final state is visible immediately; no infinite animation.
- No animation continues after leaving the page.

## Print and PDF

- `?print=1` renders every deck slide at 16:9 without the HUD; report print styles render complete pages.
- No clipped content in print layout.
- Chart canvases render at print size.
- Text remains selectable.
- Use the browser's print CSS; do not claim a true vector PDF unless the export is verified.
- Print to PDF, check page count, and inspect a sample of pages visually.

## Offline check

- The production build succeeds.
- Serve the built output statically.
- Load with the network disabled (Playwright `context.setOffline(true)` after first load, or block external hosts).
- All pages, fonts, charts, and 3D assets load locally.
- No console errors caused by blocked requests.

## Report format

```
VERDICT: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
ARTIFACT: deck | report
WORK: name, commit/branch
RUNTIME: dev | dist
VIEWPORTS: desktop WxH, mobile WxH
PAGES: n desktop, n mobile
CHECK-ASSETS: PASS | FAIL — manifest path, item count
AUDIT-VISUAL: PASS | CONDITIONAL_PASS | FAIL — audit.json path
BACKGROUNDS: n (ids) | failures
FONTS: n distinct, data-font-count n
TYPE SYSTEMS: n (ids)
CARDS: duplicate rects n, grids n, shapes n, span/overlap yes|no, focal + n secondary
ASSETS: duplicates n, broken n, missing ids n, below 1x n
MOBILE 390: 0 overflow | list with selectors
CONSOLE: 0 errors | list
NETWORK: 0 failed | list
OVERFLOW: 0 | list with selectors
INTERACTIONS: n tested, n passed | failures
MOTION: pass | issues
REDUCED MOTION: pass | issues
PRINT: pass | issues
OFFLINE: pass | issues
SCREENSHOTS: desktop and mobile paths
AUDIT JSON: path
ROUNDS: 1 baseline → 2 verification; changed gates rescored
FIXES APPLIED: list
LIMITATIONS: list
```

## Rules

- Do not report PASS from a type check, a build, or one script alone.
- Do not hide a failed gate behind an average score.
- Rerun both audit scripts and take new screenshots after every visual fix.
- Review the contact sheet yourself; do not delegate visual judgment to a script.
- If a fix changes layout, rerun the overflow and card checks for that page.
- If a font is missing, fix the loading, not the screenshot.
- Keep round-1 and round-2 evidence; list what changed between them.
- For style rotations, verify the shared spine: grid origin, type roles, semantic color logic, and interaction grammar must survive every act.
- `NOT_RUN` is never `PASS`.

## Reference loading

- `references/visual-engine/README.md` §6 — automated hard gates and audit hooks.
- `references/visual-engine/generation-workflow.md` §3–6 — C1–C10, A1–A10, two-round protocol, verdicts.
- `references/visual-engine/card-grammar.md` §8–9 — mobile substitutions and rect/attribute hooks.
- `references/visual-engine/asset-curation.md` §11 — Module 11 audit acceptance.
- `references/qa/checklist.md` and `references/qa/rubric.md` — review checklist and scoring.

## Anti-patterns

- Screenshotting only the cover or only desktop.
- Reporting PASS while `audit.json` says FAIL or was never generated.
- Ignoring console errors because the page "looks fine".
- Measuring overflow on a scaled deck canvas without the inverse transform.
- Reusing round-1 screenshots after round-2 fixes.
- Testing interactions only with a script and never looking at the result.
- Declaring a print mode that was never opened.
- Claiming offline support without disabling the network.
- Treating a script PASS as a human-gate PASS.

## ACQAS compliance

The deck gate is `scripts/deck-audit.mjs` over every slide; `scripts/audit-visual.mjs` is the report gate. The pre-delivery critic is mandatory: `qa/acqas/<work>/critic.json` carries all four dimensions and the five screenshot-backed sign-offs. `acqas gate` aggregates the audits and is authoritative; a `CONDITIONAL_PASS` is a named limitation, not a silent pass. `NOT_RUN` in any required audit blocks release.
