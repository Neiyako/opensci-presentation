# Presentation Mode and Presenter

Normal mode is for composing and reviewing. Presentation mode is the live-talk
surface: fullscreen, auto-hiding HUD, overview, notes, timer, presenter window,
black screen and print. Nothing here changes the slide content; it changes who
can see what.

## Normal vs. fullscreen

| | Normal | Fullscreen (`F`) |
|---|---|---|
| HUD | Always visible | Visible, then fades after 2.6 s without pointer movement or a key press |
| Progress bar | Visible | Stays visible when the HUD fades |
| Cursor | Normal | Hidden by the browser after idle |
| Slide canvas | 1600×900 scaled into the window | Same canvas, scaled to the screen |

`F` calls `requestFullscreen()` on the stage. `fullscreenchange` sets
`data-presenting="true"` and starts the hide timer. Pointer movement or any
handled key resets the timer. `H` toggles the HUD manually while presenting; in
normal mode it only shows a toast explaining the behavior. Opening an overlay
(overview, chapter menu, help, notes) pins the HUD visible until the overlay
closes.

The canvas is never re-composed for fullscreen. One logical 1600×900 design is
scaled to the screen, so fullscreen and windowed output are the same layout.

## Overview

`G` or `O` opens a grid of slide cards. Cards are built from `SlideMeta`
metadata (number, chapter, title, `kind`). Thumbnails are DOM snapshots, not
images:

- A slide is captured when the deck leaves it, and the current slide is captured
  when the overview opens.
- The clone removes `canvas`, `video` and `iframe` nodes and all `id` attributes;
  interactive controls get `tabindex="-1"` and the clone is `inert`/`aria-hidden`.
- Slides that have never been visited show a number + `kind` fallback.
- A scene slide is marked `data-scene="true"`; its WebGL frame is not captured,
  so the card shows the underlying DOM/CSS composition.

Clicking a card navigates to that slide. `aria-current="page"` marks the current
card. `Esc` or a backdrop click closes the overview.

## Black screen

`B` toggles the black overlay. While black:

- The audience sees a plain black field; the presenter sees `SCREEN · BLACK`.
- Any click or `Esc` exits; `B` also exits.
- Overlays are closed when black starts.
- The deck buttons' `aria-pressed` state and the broadcast state stay in sync.

Use it for Q&A, a demo switch, or when the projector should not show the next
slide while you talk.

## Presenter window

`P` opens `presenter.html?deck=<id>&title=<title>` in a popup (1180×780). The two
windows join a `BroadcastChannel` named `opensci:<deck-id>`.

The deck broadcasts a `PresentState` on every change and once per second:

| Field | Meaning |
|---|---|
| `index`, `total` | Zero-based slide index and total |
| `slideTitle`, `chapter` | Current slide metadata |
| `notes` | Current slide's `SlideMeta.notes` (plain text) |
| `nextTitle`, `nextNotes` | Next slide preview |
| `step`, `steps` | Current fragment count and total |
| `elapsed`, `running`, `timerStarted` | Timer state |
| `black` | Black-screen state |
| `clock` | Wall clock `HH:MM` |

The presenter sends commands back:

| Command | Effect |
|---|---|
| `advance` / `next` | Next fragment, then slide |
| `retreat` / `prev` | Previous fragment, then slide |
| `first` / `last` | First / last slide |
| `jump-step` (`step`) | Jump to a fragment count |
| `black` | Toggle black screen |
| `toggle-notes` | Toggle the on-deck notes panel |
| `timer:start`, `timer:pause`, `timer:reset` | Timer control |

The presenter sends `hello` on load; the deck answers with the current state.
The presenter extrapolates `elapsed` between broadcasts while the timer runs, so
its clock stays smooth at 250 ms ticks.

Presenter keyboard: `Space`/`→`/`PageDown` advance, `←`/`↑`/`PageUp` retreat,
`Home`/`End` first/last, `B` black, `T` start/pause, `R` reset. There is no
Shift-skip in the presenter.

### Same-origin requirement

`BroadcastChannel` only connects windows on the same origin. Open both from
`http://127.0.0.1:5173` (or one deployed origin), never one from `file://` and one
from HTTP. If `BroadcastChannel` is unavailable, the deck shows a toast and opens
the notes panel instead; if the popup is blocked, the same fallback applies.

## Notes

Notes are `SlideMeta.notes`, never slide markup. They render in two places:

1. The presenter window, split on blank lines; lines starting with `- ` become a
   list.
2. The on-deck notes panel (`N` / `S`), an overlay outside `.deck-canvas`.

**Notes never enter the audience canvas.** The canvas contains only the slide
factory's output; the notes panel is a HUD overlay and is not present in print
or in the presenter's audience screen. Do not render speaker text inside a
slide "temporarily".

Missing notes render a prompt reminding the author to write what the slide
proves, the data's provenance, and the transition sentence.

## Timer

- `T` starts or pauses; the timer also auto-starts on the first user-driven
  advance/retreat.
- `R` in the presenter or the reset button in the notes panel resets it.
- The deck HUD shows `mm:ss`; the presenter shows elapsed time and state
  (`未开始` / `计时中` / `已暂停`).
- Timer state is broadcast; reloading the deck resets the timer (it is not
  persisted).

## Print / PDF

Append `?print=1` to any deck URL. The deck mounts every slide into a vertical
`.deck-print` stack instead of the interactive stage:

- Each page is a 1600×900 logical slide; the browser prints in landscape.
- Factories run with `reducedMotion: true` and `quality: 'low'`; only `enter()` is
  called, not `step()`.
- Step elements are not prepared in print mode, so the final state prints.
- Fonts are awaited and one animation frame is allowed before the print bar
  appears.
- The print bar offers "Print / Save PDF" and "Back to deck"; the audience HUD
  and WebGL canvases are not part of the print surface.

The PDF is the browser's print output. Backgrounds require "Background graphics"
in the print dialog. Animations, interactions and live 3D are not preserved;
treat the PDF as a static archive and say so in the handoff.

## Recovery

| Failure | Behavior |
|---|---|
| Reload / crash | `#slide-id` hash and `sessionStorage["opensci:<id>:slide"]` restore the slide; `DeckOptions.start` sets a first-run entry |
| Bad hash | Falls back to `start`, then the stored session slide, then slide 0 |
| Slide factory throws | A `RENDER ERROR` panel with the stack replaces that slide; the deck stays navigable and never shows placeholder content |
| Navigation hook fails | Toast "页面切换失败，请查看控制台"; the queue continues |
| Fullscreen refused | Toast; the deck stays in normal mode |
| Presenter popup blocked | Toast + notes panel |
| `BroadcastChannel` missing | Toast + notes panel; the deck works alone |
| Fonts slow | The deck waits for `document.fonts.ready` before marking ready and scaling |
| Print page failure | The error panel is placed on that print page; other pages still print |
| Mobile portrait | A dismissible hint recommends landscape; dismissal is stored in `sessionStorage` |

The recovery rule is: degrade the control surface, never the content. A broken
presenter link must not stop the talk; a broken slide must be visible as broken,
not silently blank.
