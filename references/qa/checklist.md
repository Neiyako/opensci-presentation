# Executable QA Checklist

Run every check against the built deck served over HTTP (not `file://`). Record evidence paths. Do not mark a check PASS from source inspection.

This checklist is deck-scoped (fixed 1600×900 canvas). Report artifacts scroll and are audited at 390 px with §16 and `scripts/audit-visual.mjs`.

## 0. Setup

```bash
npm ci
npm run build
npm run preview -- --port 4173
```

Playwright baseline:

```ts
import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
});
const page = await context.newPage();
const consoleErrors: string[] = [];
const failedRequests: string[] = [];
page.on('console', m => m.type() === 'error' && consoleErrors.push(m.text()));
page.on('pageerror', e => consoleErrors.push(String(e)));
page.on('requestfailed', r => failedRequests.push(`${r.url()} :: ${r.failure()?.errorText}`));
await page.goto('http://localhost:4173/examples/scientific/', { waitUntil: 'networkidle' });
```

## 1. Load & console

- [ ] Page loads with HTTP 200; no blank screen.
- [ ] `consoleErrors.length === 0`.
- [ ] `failedRequests.length === 0` (excluding intentionally aborted prefetch).
- [ ] No 404 for fonts, images, models, favicon.
- [ ] `document.fonts.status === 'loaded'` after `document.fonts.ready`.
- [ ] No unhandled rejection on slide changes.

**Fail**: any blocking error, missing critical asset, or blank slide.

## 2. Slide coverage

```ts
const ids = await page.evaluate(() =>
  [...document.querySelectorAll('[data-slide-id]')].map(el => el.getAttribute('data-slide-id'))
);
```

- [ ] Total slide count matches deck definition.
- [ ] Every slide reachable forward and backward.
- [ ] Each slide has a unique `id`, title, and chapter (if applicable).
- [ ] Overview lists every slide; clicking each navigates correctly.
- [ ] URL hash updates and deep-links correctly.
- [ ] Reload on slide N restores slide N.

**Fail**: unreachable slide, duplicate id, wrong restore.

## 3. Overflow & occlusion

For the current slide, after entrance completes:

```ts
const issues = await page.evaluate(() => {
  const canvas = document.querySelector('.deck-canvas')!.getBoundingClientRect();
  const out: string[] = [];
  document.querySelectorAll('.slide *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.left < canvas.left - 2 || r.top < canvas.top - 2 ||
        r.right > canvas.right + 2 || r.bottom > canvas.bottom + 2) {
      out.push(`outside: ${el.tagName}.${el.className}`);
    }
    if (el instanceof HTMLElement && el.scrollHeight > el.clientHeight + 2 &&
        getComputedStyle(el).overflowY !== 'auto' &&
        getComputedStyle(el).overflowY !== 'scroll') {
      out.push(`clipped: ${el.tagName}.${el.className}`);
    }
  });
  return out;
});
```

- [ ] No element outside the canvas (allow deliberate bleed with `data-bleed`).
- [ ] No clipped text (`scrollHeight > clientHeight` without scroll).
- [ ] No text occluded by chrome/overlays.
- [ ] Repeat at 1280×720 and 1366×768.

**Fail**: any essential text outside/clipped/occluded.

## 4. Typography & fonts

- [ ] All text uses the intended families (computed style check).
- [ ] CJK + Latin mixed lines have no fallback boxes (`□`/tofu).
- [ ] Body text ≥ 24 px in canvas coordinates; captions ≥ 16 px.
- [ ] No text below 14 px rendered size at 1280×720; report body ≥16 px and captions ≥13 px at 390 px.
- [ ] Line lengths within 45–75 Latin characters.
- [ ] No widows/orphans in headings at 1600×900.

**Fail**: tofu, unreadable body, fallback serif on a sans deck.

## 5. Color & contrast

- [ ] Compute contrast for every text/background pair; body ≥ 4.5:1, large ≥ 3:1.
- [ ] Chart marks ≥ 3:1; colorblind simulation checked.
- [ ] No meaning conveyed by color alone.
- [ ] Dark/light theme (if present) both pass.

Tool: axe-core for automated checks; manual spot check for images/scrims.

## 6. Keyboard

- [ ] `Tab` reaches every control; focus ring visible.
- [ ] `→`/`Space` next; `←` previous; `Home`/`End` first/last.
- [ ] `G` overview; `Esc` closes; focus returns.
- [ ] `S` notes; `P` presenter (popup may be blocked—handle).
- [ ] `F` fullscreen; `Esc` exits.
- [ ] Interactive slide widgets don't break deck navigation.
- [ ] No focus trap outside dialogs.

**Fail**: keyboard-only user cannot complete the deck.

## 7. Interactions

For each data/3D/interactive slide:

- [ ] Every button/control produces a visible, correct state change.
- [ ] Slider updates values, axes, and units coherently.
- [ ] Tabs/accordion/tooltip keyboard accessible.
- [ ] Chart hover/focus shows tooltip; touch tap works.
- [ ] 3D orbit/zoom/reset works; no page scroll trap.
- [ ] Empty/loading/error states exist where applicable.
- [ ] No dead controls.

**Fail**: any promised interaction that does nothing.

## 8. Animation & reduced motion

- [ ] Transitions complete without double slide or blank frame.
- [ ] No layout shift after entrance (CLS ≈ 0).
- [ ] Animations cancel on slide change; no replay storm.
- [ ] `reducedMotion: 'reduce'` context: no transform animations > 100 ms; all content visible.
- [ ] Auto-rotation/parallax disabled under reduced motion.
- [ ] No flash > 3 Hz.

**Fail**: motion sickness, content hidden in reduced mode, animation leak.

## 9. Viewports

Repeat load + overflow + screenshot at:

- [ ] 1920×1080
- [ ] 1600×900
- [ ] 1366×768
- [ ] 1280×720
- [ ] 1024×768 (tablet landscape)
- [ ] 390×844 (phone portrait; rotate hint/mobile preview acceptable if documented)

Check: canvas centered, letterboxing intentional, chrome usable, no horizontal scroll.

## 10. Screenshots

```ts
let i = 0;
for (const id of ids) {
  await page.goto(`http://localhost:4173/examples/scientific/#${id}`);
  await page.waitForTimeout(1200); // transition + entrance; replace with a readiness signal
  await page.screenshot({ path: `qa/scientific/${String(++i).padStart(2,'0')}-${id}.png` });
}
```

- [ ] Every slide has a 1600×900 screenshot.
- [ ] Contact sheet built (3–4 columns) for review.
- [ ] Key slides re-captured after fixes.
- [ ] Screenshots compared side by side for style consistency and layout diversity.

Readiness signal preferred over fixed waits: expose `window.__deckReady === true` after entrance completes.

## 11. Offline

- [ ] DevTools Network → Offline; reload; all slides render.
- [ ] No external requests (filter Network by domain).
- [ ] Fonts/images/models load from relative paths.
- [ ] Local-server instructions work from a clean clone.
- [ ] Single-file build (if shipped) opens via double-click.

**Fail**: any critical asset requires network.

## 12. Print / PDF (if claimed)

- [ ] `?print=1` shows all slides, one per page.
- [ ] Page count = slide count.
- [ ] No clipped content; charts render final state.
- [ ] 3D slides show poster/snapshot, not blank canvas.
- [ ] Text selectable where possible.
- [ ] Print preview at 1600×900, margins zero.

## 13. Performance & memory

- [ ] Transition ≥ 45 fps (target 60).
- [ ] No long task > 200 ms on slide enter.
- [ ] Visit every slide twice; JS heap returns near baseline (allow GC noise).
- [ ] WebGL renderer count does not grow (`renderer.info.memory` or chrome://gpu).
- [ ] Bundle sizes within budget (see performance-offline.md).
- [ ] Lighthouse performance ≥ 85 desktop (supplement, not a substitute).

## 14. Content integrity

- [ ] Slide-by-slide claim map exists.
- [ ] Every number traces to data/source.
- [ ] Synthetic/demo data labeled on-slide.
- [ ] No fabricated citations, logos, or results.
- [ ] Artist/model/source attributions present.
- [ ] No placeholder text or unfinished slide.

## 15. Verdict file

```json
{
  "deck": "scientific",
  "commit": "abc1234",
  "browser": "Chromium 1255",
  "viewport": "1600x900",
  "checks": [
    { "id": "console", "label": "PASS", "evidence": "qa/logs/console.json" },
    { "id": "overflow", "label": "FAIL", "evidence": "qa/screenshots/07-methods.png" }
  ],
  "score": { "visual": 0, "composition": 0, "color": 0, "motion": 0,
             "interaction": 0, "content": 0, "engineering": 0, "accessibility": 0 },
  "hardGates": "FAIL",
  "overall": "FAIL"
}
```

- [ ] Every FAIL has a screenshot/log and a severity.
- [ ] Every score has evidence.
- [ ] `NOT_RUN` items are listed separately.
- [ ] Final verdict is consistent with the rubric.

## 16. Report artifacts (report mode)

A `report` is a scrolling responsive document, not a 1600×900 canvas; the deck checks above do not apply. Run `scripts/audit-visual.mjs` with `--mobile 390x844` and check:

- [ ] At 390 px, `document.documentElement.scrollWidth - clientWidth` ≤ 2 px.
- [ ] No card or media is clipped; cards stack in DOM order; no card scrolls horizontally.
- [ ] Body ≥16 px and captions ≥13 px at 390 px; line length ≤75 Latin characters.
- [ ] Interactive targets ≥44×44; a tablist keeps one tab stop and responds to arrow keys.
- [ ] Background systems rotate only at section boundaries; text has a scrim or solid field.
- [ ] Screenshots at 1440×1000 and 390×844; `audit.json` has zero findings.
