# Accessibility for Presentations

A presentation is a public artifact. Accessibility is not a post-pass; it constrains layout, motion, color, and interaction from the start.

## 1. Structure

- Each slide is a `<section>` with an accessible name: `<h1>`/`<h2>` as the first heading, `aria-labelledby` on the section.
- The slide container has `role="region"` and `aria-roledescription="slide"`, plus `aria-label="Slide 3 of 12"`.
- One `<h1>` per slide (the slide title); support with `<h2>`/`<h3>`, not skipped levels.
- Reading order = DOM order. Do not reorder with CSS grid/flex in ways that break narrative order.
- Decorative elements get `aria-hidden="true"`; informative images get meaningful alt text.
- Slide changes announce via a polite live region: `"Slide 3 of 12: Title"`. Do not announce every animation.

## 2. Keyboard

- All navigation and controls work without a pointer.
- Default map: arrows/Space/PageUp/PageDown/Home/End; `G` overview; `C` chapters; `S` notes; `P` presenter; `F` fullscreen; `Esc` close; `?` help.
- Do not trap focus except inside modal overlays (overview, help); Esc closes and returns focus to the trigger.
- Visible focus ring: 2 px minimum, 3:1 contrast against adjacent colors; never `outline: none` without a replacement.
- Interactive elements are real `<button>`/`<a>`/`<input>`, not clickable `<div>`.
- Skip links within a slide if it has a long scroll area.
- Slide-local widgets must not steal arrow keys from deck navigation unless focused; document the exception.

## 3. Color and contrast

- Text: ≥ 4.5:1 for normal text, ≥ 3:1 for large text (≥ 24 px or ≥ 18.66 px bold).
- Graphical objects and UI boundaries: ≥ 3:1.
- Never use color alone for meaning (series identity, status, heatmap classes); add labels, patterns, or icons.
- Test with grayscale and deuteranopia/protanopia simulation.
- Projector gamma reduces contrast: aim for 7:1 for body text on projected slides, and avoid pure #000/#fff pairs that bloom.
- Verify the chosen palette with a contrast tool and record ratios in the design system.

## 4. Motion

- Respect `prefers-reduced-motion: reduce`: remove parallax, auto-rotation, camera moves, long reveals; use ≤ 100 ms opacity swaps.
- Provide an in-app toggle; default to the OS setting; persist the user's choice.
- No flashing > 3 times per second; avoid full-screen white flashes.
- Auto-playing motion must pause on interaction and be pausable.
- Do not convey information only through motion; the final static state must contain it.

## 5. Charts and data

- Provide a title and a text summary of the main finding next to each chart.
- Canvas charts need an accessible alternative: a `<table>` (visually hidden or toggleable) or a concise description with key values.
- SVG charts: label marks, avoid thousands of focusable nodes; group and summarize.
- Never rely on hover for essential values; provide tap/focus/pinned tooltips.
- State units, `n`, and source in text, not only in the tooltip.
- For color scales, include a legend with values and a note on missing data.

## 6. Images, 3D, and media

- Alt text describes the information, not the appearance: "Lidar point cloud showing a 12 m corridor with two obstacles", not "3D image".
- Complex images need a longer description in notes or a caption.
- 3D scenes need a static fallback image and a text description of the key spatial facts.
- Video needs captions; audio needs a transcript. Autoplay is off by default.
- Do not put essential text inside an image; keep it as HTML.

## 7. Forms and controls

- Every input has a visible `<label>`; placeholders are not labels.
- Sliders: native `<input type="range">`, `aria-valuetext` with units, keyboard step, reset.
- Toggles: `role="switch"` + `aria-checked` or a native checkbox; label names the state.
- Tabs: ARIA tab pattern; arrow keys move; `aria-selected`; panel labelled by tab.
- Accordions: `aria-expanded` + `aria-controls`; content remains in the DOM.
- Tooltips: `aria-describedby`; dismissible with Esc; hover and focus both trigger.
- Touch targets ≥ 44×44 CSS px where possible; never < 24×24.
- Error messages are text, associated with the field, and announced.

## 8. Typography and layout

- Body text ≥ 24 px at 1600×900 (≈ 18 px at 1280×720 after scaling) for projection; supporting text ≥ 18 px canvas.
- Line length 45–75 characters for Latin; 20–35 characters for CJK.
- Line height 1.4–1.6 for body; 1.05–1.2 for display.
- Avoid justified text in narrow columns; avoid all-caps for long text; letter-spacing ≥ 0.05em for caps.
- Do not place text over busy imagery without a scrim; ensure contrast in the worst region.
- Support 200% zoom without clipping essential content; test at 1280×720 and 200% browser zoom.

## 9. Language and content

- Set `<html lang="zh-CN">` or the correct language; mark language changes with `lang` attributes (e.g., English terms inside Chinese).
- Use plain language for claims; define acronyms on first use.
- Provide speaker notes that do not rely on color or pointing ("the teal line" → "the upper line").
- Avoid ableist metaphors; describe people with neutral language.

## 10. Test protocol

1. Keyboard-only walkthrough of all slides and overlays.
2. Screen reader spot check (VoiceOver on macOS, NVDA on Windows): slide titles, notes, chart summaries, control names.
3. Contrast audit of every text/background pair; record ratios.
4. Reduced-motion walkthrough; verify content completeness.
5. 200% zoom at 1280×720; verify no clipped essential content.
6. Touch test on a tablet: swipe, tap targets, tooltips.
7. Automated checks (axe-core) as a supplement, not a substitute.
8. Record PASS / CONDITIONAL_PASS / FAIL / NOT_RUN with evidence for each item.
