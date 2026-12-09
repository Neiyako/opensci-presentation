# Install and Deploy

## Requirements

- Node.js 20 or newer (22 LTS recommended)
- npm 10+
- A modern browser (Chromium, Firefox, Safari)
- For visual QA: Playwright Chromium (`npx playwright install chromium`)

No accounts, API keys, databases or network services are required.

## Local development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. The landing page links to seven entries:

- `/examples/scientific/` — research talk
- `/examples/robotics/` — engineering defense
- `/examples/product/` — product narrative
- `/examples/journal/` — system demo
- `/examples/signals/` — concept teaching deck
- `/examples/editorial/` — scrollable visual essay
- `/examples/east-climate/` — climate data field note

The English landing page is at `/en/`; the motion gallery is at `/gallery.html`.

## Install as an Agent Skill

The repository is a valid Agent Skill: `SKILL.md` at the root, sub-skills under `skills/<name>/SKILL.md`, references under `references/`.

```bash
npm run install:skills
```

Default destination:

```
${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/opensci-presentation
```

The installer copies `SKILL.md`, `skills/`, `references/` and `LICENSE`. It refuses to overwrite an existing install unless you pass `--force`:

```bash
npm run install:skills -- --force
```

Preview without writing:

```bash
npm run install:skills -- --dry-run
```

Restart the agent session after installing. Other Agent Skills-compatible hosts can copy the same four paths into their own skills directory.

## Build

```bash
npm run build
```

This runs the TypeScript check first, then Vite. Output goes to `dist/` with relative asset URLs.

## Serve the build offline

Any static server works. The repository includes one:

```bash
npm run serve
```

It serves `dist/` at `http://127.0.0.1:4173`. To prove offline capability, build once, stop the network, then load the page; fonts, charts and 3D assets are local.

The build can also be copied to a USB drive and served from a laptop without internet access. `dist/` also contains `docs/`, `skills/`, `references/`, `SKILL.md` and the READMEs, so the offline package is self-documenting and can be installed as a skill.

## Verification

```bash
npm run check     # type check + structural/project checks
npm run test      # Playwright smoke suite
npm run qa        # screenshots + interaction assertions + verdict
npm run verify    # check + test + build
```

`npm run qa` starts Vite automatically if nothing is listening on 5173. To reuse another server:

```bash
BASE_URL=http://127.0.0.1:8080 QA_SERVER=external npm run qa
```

Evidence lands in `qa/` (git-ignored): per-slide PNGs, `report.json`, `interactions.json`, `verdict.json`.

## Print / PDF

Open a deck with `?print=1`:

```
http://127.0.0.1:4173/examples/scientific/?print=1
```

Every slide is rendered on its own printed page at 16:9. Use the browser's print dialog and choose “Save as PDF”. The output is the browser's print rendering; there is no separate PDF library.

## Troubleshooting

**Port already in use** — Vite uses 5173 with `--strictPort` in QA and tests. Stop the other process or set `QA_PORT`.

**Playwright browser missing** — run `npx playwright install chromium`.

**CJK font looks different on another OS** — Latin faces are bundled; CJK falls back to the platform's system fonts (`PingFang SC`, `Songti SC`, `Noto Serif CJK`, `Microsoft YaHei`). Install a source-han font if the target machine has none.

**3D slide is blank** — check WebGL support. The examples show a static fallback when WebGL is unavailable; the rest of the deck still works.

**Print pages are clipped** — print from the deck's `?print=1` view, not from the interactive canvas. Set margins to “None” and enable background graphics.
