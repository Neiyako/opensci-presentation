# CJK Typesetting

Chinese, Japanese, and Korean text has different metrics and line-breaking rules from Latin. Most "AI-looking" Chinese slides fail on spacing, punctuation, and weight matching rather than on font choice.

## 1. Font stacks

Use system-first stacks so an offline deck never falls back to a serif default:

```css
/* Sans */
--font-cjk-sans: "Source Han Sans SC", "Noto Sans SC", "PingFang SC",
  "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
/* Serif */
--font-cjk-serif: "Source Han Serif SC", "Noto Serif SC", "Songti SC",
  "SimSun", serif;
/* Kai / literary */
--font-cjk-kai: "LXGW WenKai", "Kaiti SC", "STKaiti", serif;
/* Mono */
--font-cjk-mono: "Sarasa Mono SC", "Noto Sans Mono CJK SC", monospace;
```

- macOS: PingFang SC / Songti SC / Kaiti SC.
- Windows: Microsoft YaHei / SimSun.
- Linux: Noto Sans CJK SC / Noto Serif CJK SC.
- Bundle Source Han/Noto subsets only for Latin-heavy decks; CJK files are large.

## 2. Punctuation

- Use full-width Chinese punctuation in Chinese sentences：，。！？：；、……—— and 「」or “” for quotes.
- Do not mix ASCII `,` `.` `?` inside Chinese body text unless the token is code/URL.
- Chinese quotation marks: 「」 for titles/terms, “” for speech; pick one system per deck.
- Parentheses: use full-width （）in Chinese text; half-width for Latin-only content.
- Ellipsis: `……` (two ellipsis characters), not `...`.
- Dashes: `——` (two em dashes) for Chinese interruption; `–` for ranges in Latin.

## 3. Mixed Chinese–Latin spacing

- Add approximately 0.25em space between CJK and Latin/digits: `使用 Vite 构建` not `使用Vite构建`.
- Do not add spacing between CJK and full-width punctuation.
- If the engine supports it, use `text-spacing-trim: space-all` / `text-autospace: normal`; otherwise insert a thin space or use a small `margin` via a span. Do not rely on `letter-spacing` for this.
- Keep Latin words unbroken; allow line breaks between CJK and Latin.

## 4. Line breaking and justification

- Chinese lines can break between almost any two Han characters, but not before closing punctuation (`，。！？：；」）`) or after opening punctuation (`「（`).
- Avoid `text-align: justify` for Chinese on the web: it creates uneven spacing and "rivers". Use `text-align: start` or `text-wrap: pretty`.
- For headlines, break by semantic phrase, not by character count.
- Set `line-break: strict` and `word-break: normal`; avoid `break-all` except for URLs.
- Latin words inside Chinese should use `overflow-wrap: break-word` only as a fallback.

## 5. Line height and measure

- Body CJK line-height: 1.7–1.9 (higher than Latin 1.5–1.65) because of dense glyphs.
- Display CJK line-height: 1.15–1.35; Chinese characters need more leading than Latin caps.
- Measure: 28–38 Chinese characters per line for body; 12–20 for headlines.
- Avoid long paragraphs; Chinese readers tolerate shorter lines on screen.

## 6. Weight and style

- CJK families often ship fewer weights. Source Han/Noto have 7; PingFang has 6; SimSun has 1–2.
- Never use faux bold (`font-synthesis: none`) for Chinese; it smears strokes. Select a real weight.
- Never use faux italic for Chinese; use a Kai face or a real italic Latin for emphasis.
- Weight matching: Latin 500 pairs with CJK 400–500; Latin 700 with CJK 600–700. Test at final size.
- Avoid ultralight CJK at projection sizes; strokes disappear.

## 7. Numerals and units

- Use proportional or tabular numerals deliberately: tabular for tables/metrics, proportional for prose.
- Latin digits in Chinese text keep half-width; add the CJK–Latin space.
- Units: `25 ms`, `3.2 GB`, `pH 7.4`; keep a non-breaking space between number and unit.
- Percent: `42%` in Latin context; `42%` is acceptable in Chinese, avoid `42 ％`.
- Ranges: `2020–2024` with en dash, no spaces.

## 8. Font loading strategy

1. Prefer system CJK fonts for body; zero download, instant render.
2. Bundle a Latin display face (WOFF2, subset to used glyphs) with `font-display: swap`.
3. If a specific CJK display face is required (e.g., Smiley Sans, LXGW WenKai), subset it to the deck's actual characters with `pyftsubset` or Fontsource unicode-range files.
4. Preload only the display font; body fonts can load late.
5. Set `size-adjust`/`ascent-override` on fallbacks to reduce layout shift (CLS).
6. Test with fonts blocked: the deck must remain readable and not overflow.

## 9. Vertical and decorative type

- Vertical CJK (`writing-mode: vertical-rl`) is valid for short titles and editorial accents; never for body.
- Rotated CJK is harder to read; keep to ≤6 characters and non-critical.
- Letter-spacing on CJK: use sparingly (0.02–0.08em) for labels; wide tracking makes Chinese look broken.
- Do not outline CJK strokes for "style"; it destroys legibility at projection size.

## 10. Common mistakes

- `font-family: Inter` only → Chinese falls back to a random serif or boxes.
- Letter-spacing 0.2em on a Chinese headline.
- ASCII commas in Chinese sentences.
- Missing space around Latin terms, or spaces inserted everywhere including before punctuation.
- Faux bold/italic on Chinese.
- Body line-height 1.4 → dense wall.
- Justified Chinese text with huge word gaps.
- Using Japanese glyph variants for Chinese (e.g., `直`/`骨` differences) — set `lang="zh-CN"` and a SC-first stack.
- Titles set in a display face that lacks the needed characters → silent fallback mid-word.

## 11. Checklist

- [ ] `lang="zh-CN"` on the document and CJK text containers.
- [ ] SC-first font stack with system fallbacks.
- [ ] Full-width punctuation in Chinese sentences.
- [ ] CJK–Latin spacing present where needed.
- [ ] Body line-height ≥1.7; display ≥1.15.
- [ ] No faux bold/italic; real weights selected.
- [ ] Line breaks avoid orphaned punctuation.
- [ ] Headline characters all exist in the chosen display face (test the exact string).
- [ ] Offline render tested with network disabled.
