---
name: presentation-navigation
description: Specifies the live-presentation layer: keyboard, wheel, touch, hash routing, overview grid, chapter menu, speaker notes, timer, presenter window, fullscreen, deep links, and presenter recovery. Use when designing how the speaker and audience move through a deck. Triggers: "演讲", "导航", "speaker notes", "overview", "presenter view", "快捷键", "fullscreen", "presentation mode". Not for slide content (use storytelling) or runtime implementation details (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Presentation Navigation

## Role

The deck is used live. Design the navigation and presenter experience so the speaker can move confidently, recover from mistakes, and keep the audience oriented.

## Navigation model

- Slide index is the single source of truth.
- Hash route: `#/slide-id` or `#/3`; deep links restore the slide and its state.
- `sessionStorage` remembers the last slide for accidental refreshes.
- Keyboard: arrows, PageUp/PageDown, Home/End, Space; Esc exits overlays.
- Wheel: one gesture per slide with a cooldown; do not skip two slides from one trackpad flick.
- Touch: horizontal swipe with a threshold; vertical swipes ignored.
- HUD: progress, current/total, chapter label, overview button, notes button, fullscreen.
- Never trap keyboard focus in the HUD.

## Overview

- A grid of slide thumbnails, titled by slide id or short label.
- Clicking a thumbnail navigates and closes the overview.
- Arrow keys move the selection; Enter activates.
- The overview is a navigation aid, not a second design system; thumbnails may be simplified screenshots or rendered miniature slides.
- Show the current slide as selected.
- Do not render live interactive charts inside overview thumbnails; use static snapshots.

## Chapter menu

- For decks over ~8 slides, group slides into acts.
- The menu lists acts with their slide ranges.
- The current act is visible in the HUD.
- Chapter transitions may use a different visual treatment; the menu reflects it.

## Speaker notes

- Notes are per slide, hidden from the audience.
- Open with `N` or the HUD notes button.
- Notes panel: current slide title, key line, evidence reminders, timing target, next-slide cue.
- Notes must not contain fabricated claims; they may contain reminders.
- Notes persist with the deck and work offline.

## Timer

- Shows elapsed time and optional target per act.
- A warning state after the target is exceeded; no alarm sound by default.
- Timer state is local; it does not sync to the audience.
- Reset is explicit.

## Presenter window

- Opens a second window with current slide, next slide preview, notes, timer, and controls.
- Uses `BroadcastChannel` when available; fall back to `localStorage` events.
- The audience window stays clean.
- If the channel fails, the presenter window still shows its own controls and explains the degraded state.
- Do not auto-open popups; require a user gesture.

## Fullscreen

- Fullscreen applies to the slide stage, not the HUD.
- Exit fullscreen restores the previous layout and scale.
- Recompute scale after fullscreen change.
- On mobile, fullscreen may be unavailable; provide an equivalent immersive mode.

## Print mode

- `?print=1` renders a vertical stack of slides at 16:9.
- HUD, notes, and controls are hidden.
- Every slide is fully rendered, including charts and 3D (static snapshot if needed).
- Page breaks fall between slides.
- This is for PDF export and handouts, not for live presenting.

## Deep links and state

- A slide's interactive state may be encoded in the hash only when sharing that state is useful; otherwise reset to default.
- Do not put large state in the URL.
- Invalid slide ids fall back to the first slide with a visible notice.

## Recovery

- If the deck throws on a slide, show the slide frame with an error notice and keep navigation working.
- If fonts fail, show fallbacks without shifting the layout.
- If WebGL fails, show the static fallback and a note.
- If the presenter window disconnects, the audience view continues.
- A refresh restores the last slide.

## Accessibility

- All controls are reachable by keyboard.
- Focus is visible on both light and dark fields.
- Announce slide changes with an `aria-live` region.
- Provide a skip-to-content control if the HUD is long.
- Reduced motion does not remove navigation, only transitions.

## Output

```
NAV: keys / wheel / touch / hash
OVERVIEW: behavior
CHAPTERS: structure
NOTES: content model
TIMER: behavior
PRESENTER: channel + fallback
FULLSCREEN: behavior
PRINT: behavior
RECOVERY: failure states
A11Y: keyboard + announcements
```

## Anti-patterns

- A deck with no overview for 20+ slides.
- Speaker notes that are a copy of the slide text.
- A presenter window that requires a network connection.
- A timer that keeps running after the talk ends with no reset.
- Deep links that restore a slide but not its readable state.
- Wheel navigation that skips slides.
- Hidden navigation that the speaker cannot discover.

## ACQAS compliance

A presenter or notes requirement needs `qa/acqas/<work>/presenter.json`: popup opens, step text syncs, notes text is absent from the audience canvas, black screen toggles. A fragments requirement needs `fragments.json`: advance, `Shift + →` skip, `finishSteps()`, zero pending steps. Code that defines these behaviors is not evidence that they work in the browser.
