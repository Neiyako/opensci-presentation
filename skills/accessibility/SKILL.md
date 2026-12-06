---
name: accessibility
description: Audits and implements accessibility for web presentations: keyboard navigation, focus management, screen-reader semantics, contrast, reduced motion, captions, alt text, touch targets, and cognitive load. Use before delivery and whenever interaction or motion is added. Triggers: "无障碍", "可访问性", "键盘导航", "对比度", "减少动态效果", "屏幕阅读器", "accessibility audit", "keyboard navigation", "reduced motion", "WCAG". Not for visual style decisions (use art-direction) or performance tuning (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Accessibility

## Role

Ensure the presentation is operable and understandable by people with visual, motor, auditory, and cognitive differences, without degrading the designed experience for everyone else. Accessibility is a delivery gate, not a post-launch patch.

## When to invoke

- Any deck with navigation, animation, charts, video, or interactive controls.
- Before final delivery and after any interaction change.
- When a stakeholder requests WCAG conformance or an accommodation.
- When motion, contrast, or keyboard behavior is in question.

## Inputs

- Target conformance level, default WCAG 2.2 AA.
- Interaction inventory: keyboard commands, pointer interactions, focusable elements.
- Motion inventory: transitions, autoplay, parallax, looping animation.
- Media inventory: images, charts, video, audio, 3D scenes.
- Target browsers and assistive technologies.

## Workflow

1. Define the keyboard map and implement it globally: ArrowRight/Space/PageDown next, ArrowLeft/PageUp previous, Home/End first/last, G overview, F fullscreen, S notes, P presenter, Escape close overlay. Do not trap focus except inside a modal, and always provide an escape.
2. Manage focus per slide. On slide change, move focus to the slide container or its heading, set `tabindex="-1"`, and announce the new slide through a polite live region. Return focus to the trigger when an overlay closes.
3. Use semantic structure: one `h1` per deck or chapter, ordered headings, `<main>`, `<nav>`, `<aside>` for notes, `<button>` for actions, `<a>` for navigation. Do not use clickable divs.
4. Provide visible focus. A 2 px focus ring with at least 3:1 contrast against both the component and the background; never `outline: none` without a replacement. Focus must not be hidden behind sticky chrome.
5. Check contrast: body >= 4.5:1, large text >= 3:1, UI boundaries and icons >= 3:1. Test the actual rendered colors, including overlays and gradients. Do not rely on color alone for state, category, or data series.
6. Respect reduced motion. On `prefers-reduced-motion: reduce`, disable autoplay, parallax, looping decoration, and long transitions; replace movement with opacity or instant states. Provide a manual motion toggle as well. Any motion longer than 5 seconds needs a pause.
7. Keep flashing below three times per second. Avoid strobing, rapid zoom, and full-screen high-contrast flicker.
8. Write alt text by function: describe the information an image conveys, not its pixels. Mark decorative images with empty alt. For complex charts, provide a short alt summary plus a data table or detailed description in notes. For 3D, describe the object, viewpoint, and interactive affordances.
9. Caption video and provide transcripts for audio. If a slide autoplays narration, provide controls and do not rely on audio alone for meaning.
10. Check touch and pointer targets: at least 44x44 CSS px for controls; support swipe and visible next/prev buttons; do not require hover for essential information.
11. Support text resize and zoom to 200% without clipping critical content. Because presentation canvases scale, ensure the chrome and notes remain usable at zoom.
12. Test with keyboard only, a screen reader (VoiceOver/NVDA), forced colors, reduced motion, and at least two viewport sizes. Record pass/fail per check.

## Decision rules

- Accessibility fixes must not remove content; provide an equivalent path instead.
- If an interaction cannot be made keyboard-accessible, provide a non-interactive equivalent that conveys the same insight.
- Autoplay is off by default for anything longer than a brief transition.
- Contrast failures are fixed at the token level, not with one-off overrides.
- Do not use `aria-hidden` on focusable content.
- Live regions announce slide number and title, not every animation frame.
- Prefer native elements over ARIA. The first rule of ARIA is not to use ARIA.
- Presentation chrome may be visually minimal, but its hit areas and focus states may not be.

## Quality bar

- Full deck operable with keyboard only, including overview, notes, and presenter controls.
- No focus traps, no lost focus, no invisible focus.
- Screen reader announces deck title, slide number, slide title, and interactive controls.
- All text meets AA contrast; all non-text UI meets 3:1.
- Reduced-motion mode removes non-essential motion throughout.
- Every meaningful image/chart has alt text or an equivalent data description.
- Touch targets >= 44 px and swipe navigation works.
- No content depends on hover, audio, or color alone.
- Automated checks pass and a manual keyboard/screen-reader pass is recorded.

## Anti-patterns

- `outline: none` with no focus replacement.
- Clickable divs with no role, tabindex, or key handler.
- A full-screen canvas with no text alternative or navigation.
- Autoplaying background video with no pause.
- Parallax and looping motion that ignore `prefers-reduced-motion`.
- Low-contrast captions "for aesthetics".
- Alt text like "image" or "chart".
- A custom slide deck that traps arrow keys and breaks browser zoom.
- Announcing every visual change through a live region and flooding the screen reader.

## Reference loading

- `references/design-principles/` for contrast and cognitive-load guidance.
- `references/interaction-patterns/` for keyboard and focus patterns.
- `references/motion-patterns/` for reduced-motion alternatives.
- `references/frontend-engineering/` for semantic markup and focus management.

## Hand-off

Return to `presentation-director`: accessibility checklist with pass/fail evidence, keyboard map, contrast report, reduced-motion behavior, alt-text coverage, and manual test notes. Flag any unresolved blocker to `visual-qa`; pass implementation fixes to `frontend-engineering`.
