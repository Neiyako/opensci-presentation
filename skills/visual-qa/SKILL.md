---
name: visual-qa
description: Runs real browser-based visual QA on a deck: screenshot every slide, check console and network failures, detect overflow and occlusion, test every interaction, verify offline and print modes, and produce evidence. Use before claiming a deck is done. Triggers: "验收", "截图检查", "visual QA", "浏览器测试", "overflow", "Playwright", "screenshot", "console error", "能不能交付". Not for composing slides (use layout-engine) or writing the runtime (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Visual QA

## Role

Visual quality can only be judged by looking. Code checks, type checks, and optimistic reports do not prove a slide is readable. QA produces evidence: screenshots, console logs, interaction results, and a verdict.

## Verdict scale

- PASS — all checks ran and passed.
- CONDITIONAL_PASS — checks passed with named limitations (e.g., one font fallback on a platform not tested).
- FAIL — any hard gate failed.
- INSUFFICIENT_EVIDENCE — the check could not run.
- NOT_RUN — not attempted. Never report as PASS.

## Setup

- Playwright with Chromium.
- Viewport 1600×900.
- `reducedMotion: 'reduce'` for the default capture; separately test motion enabled.
- Disable animations that block capture, but do not disable content.
- Wait for fonts (`document.fonts.ready`) and charts to finish.
- Capture each slide as a PNG at the canvas size.
- Build contact sheets for review; keep individual PNGs for evidence.

## Hard gates

A deck fails if any of these is true:

1. Console error or uncaught page error on any slide.
2. Failed network request for a local asset.
3. Text clipped or overflowing its slide canvas.
4. Overlapping title, body, chart, or footer that hides content.
5. A missing font, image, or icon (visible fallback or broken box).
6. A key interaction is unusable or throws.
7. Fabricated or placeholder content presented as real.
8. The deck requires a network connection to show core content.
9. Reduced motion breaks the final state.
10. Keyboard navigation does not reach every slide.

## Capture protocol

1. Start the dev or preview server.
2. Open `/?print=0` and wait for the first slide.
3. For each slide: navigate, wait for layout, screenshot.
4. For multi-style decks: capture every style act on a content slide, not only its cover; capture both ends of every hinge and confirm the style tokens did not break charts, focus rings or semantic colors.
5. Collect console messages and failed requests per slide.
6. Run the overflow check.
7. Run the interaction script.
8. Run the reduced-motion pass.
9. Run the print/PDF pass.
10. Run the offline pass (after build).
11. Review contact sheets; fix; repeat.

## Overflow check

For each slide:

- `scrollWidth > clientWidth` or `scrollHeight > clientHeight` on the slide.
- Any element whose bounding box extends outside the 1600×900 canvas.
- Any text element with `scrollWidth > clientWidth + 1`.
- Any element with `overflow: hidden` that is actually clipping text.
- Any absolutely positioned label overlapping another label or a chart.
- Report element selectors and text snippets, not just counts.

## Interaction check

For each interactive slide:

- Default state is visible and readable.
- Click the primary control; assert the expected text/state change.
- Keyboard: Tab reaches the control; Enter/Space activates it.
- Empty state: filter/search with no results shows a message.
- Recovery: reset or clear works.
- Leave and return: the slide returns to a sane state without errors.
- Rapid clicks do not throw or leave stale state.

## Motion check

- With motion enabled: transitions complete, no layout shift, no scrollbar appearing.
- With `prefers-reduced-motion: reduce`: final state is visible immediately; no infinite animation.
- No animation continues after leaving the slide.

## Print and PDF

- `?print=1` renders every slide at 16:9 without the HUD.
- No clipped content in print layout.
- Chart canvases render at print size.
- Text remains selectable.
- Use the browser's print CSS; do not claim a true vector PDF unless the export is verified.
- Print to PDF, check page count and a sample of pages visually.

## Offline check

- `vite build` succeeds.
- Serve `dist/` statically.
- Load with network disabled (Playwright `context.setOffline(true)` after first load, or block external hosts).
- All slides, fonts, charts, and 3D assets load from the local build.
- No console errors caused by blocked requests.

## Report format

```
VERDICT: PASS | CONDITIONAL_PASS | FAIL | INSUFFICIENT_EVIDENCE | NOT_RUN
DECK: name, commit/branch
RUNTIME: dev | dist
SLIDES: n captured
CONSOLE: 0 errors | list
NETWORK: 0 failed | list
OVERFLOW: 0 | list with selectors
INTERACTIONS: n tested, n passed | failures
MOTION: pass | issues
REDUCED MOTION: pass | issues
PRINT: pass | issues
OFFLINE: pass | issues
SCREENSHOTS: paths
FIXES APPLIED: list
LIMITATIONS: list
```

## Rules

- Do not report PASS from a type check or a build alone.
- Do not hide a failed gate behind an average score.
- Take new screenshots after every visual fix; do not reuse stale images.
- Review the contact sheet yourself; do not delegate the visual judgment to a script.
- If a fix changes layout, re-run the overflow check for that slide.
- If a font is missing, fix the loading, not the screenshot.
- Keep evidence paths reproducible.
- For style rotations, verify the shared spine: grid origin, type roles, semantic color logic and interaction grammar must survive every act.

## Anti-patterns

- Screenshotting only the cover.
- Ignoring console errors because the slide "looks fine".
- Measuring overflow on a scaled canvas without the inverse transform.
- Testing interactions only with a script and never looking at the result.
- Declaring a print mode that was never opened.
- Claiming offline support without disabling the network.
