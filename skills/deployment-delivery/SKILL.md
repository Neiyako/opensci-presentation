---
name: deployment-delivery
description: Packages a presentation for reliable delivery: static build, zero-network local serving, offline assets and fonts, single-file fallback, PDF limits, hosting, caching, and a presenter-day checklist. Use when the deck is ready to run outside the development environment. Triggers: "部署", "离线演示", "打包", "导出PDF", "现场演示", "deployment", "offline presentation", "static build", "presenter checklist". Not for visual QA (use visual-qa) or engineering implementation (use frontend-engineering).
license: MIT
metadata:
  part-of: opensci-presentation
  version: "1.0.0"
---

# Deployment & Delivery

## Role

Guarantee that the presentation opens, navigates, and renders on the presentation machine, with or without the internet. Delivery is a product surface: the deck must be launchable by a non-developer, recoverable after a refresh, and auditable for missing assets.

## When to invoke

- The deck passes visual QA and is ready for a real audience.
- The venue network is unknown, restricted, or absent.
- A static build, PDF, or hosted link is requested.
- Assets, fonts, or 3D models still depend on remote URLs.

## Inputs

- Final deck source and build command.
- Asset manifest and font licenses.
- Target machine, browser, display resolution, and projector.
- Delivery mode: local server, single-file HTML, static host, or PDF.
- Any organizational hosting constraints.

## Workflow

1. Build the static bundle with relative asset paths (`base: './'`) so it can run from any subdirectory. Confirm the build has no absolute localhost URLs.
2. Audit for remote dependencies: fonts, images, scripts, styles, analytics, map tiles, 3D assets, and API calls. Vendor every critical asset locally. Remove analytics and tracking from the presentation build.
3. Provide a zero-dependency local server (`node scripts/serve.mjs`) that binds to `127.0.0.1`, prints the URL, and serves the built directory with correct MIME types. Test with the network disabled.
4. Provide a single-file fallback for the worst case: inline JS, CSS, fonts, and critical images into one HTML file per deck. Accept the size cost; document what still needs a server (for example, external map tiles) and remove those dependencies or replace them.
5. Verify offline behavior with DevTools offline mode and with the machine's Wi-Fi disabled. Reload twice. Check that fonts, charts, 3D models, and images still render.
6. Define the PDF position honestly. Print/export mode may capture static slide states, but interactive charts, 3D, and parameter controls cannot be fully represented. Export a PDF only for archival or handout, and state which pages lose interaction. Never claim full interactive fidelity in PDF.
7. Add a recovery path: persist the current slide in the URL hash and localStorage, restore on reload, and provide a visible way to restart. A crashed tab must not lose the talk.
8. Add a load-failure surface: if a critical asset fails, show a readable fallback and a non-blocking warning rather than a blank slide. Log the failed URL.
9. Prepare hosting: GitHub Pages, Netlify, Vercel, or an internal static server. Use HTTPS, cache hashed assets immutably, and do not cache `index.html` aggressively. Verify deep links and relative paths.
10. Run the presenter-day checklist on the actual machine: browser version, fullscreen, projector resolution, fonts, sound, clicker key mapping, timer, notes window, backup copy, and a printed one-page runbook.

## Decision rules

- Local-first: the local build is the source of truth; hosting is a convenience.
- No network request is allowed for critical rendering. Optional enrichment may degrade.
- The single-file fallback is for emergencies; the served build is the primary delivery.
- Keep the deck versioned with a build timestamp and a changelog entry.
- PDF export is a static artifact, not a substitute for the live deck.
- Do not ship source maps or development tooling to the presentation machine unless needed for debugging.
- Use a dedicated presentation browser profile with no extensions, no autofill, and no update prompt during the talk.

## Quality bar

- `npm run build` succeeds from a clean install.
- The deck opens from the static server with zero console errors and zero failed requests.
- Offline mode passes after a hard reload.
- All fonts and critical images are local.
- Slide position restores after refresh.
- The presenter window and notes work on the target machine.
- PDF export, if provided, is clearly labeled as static.
- A one-page runbook exists and has been tested by someone other than the author.

## Anti-patterns

- Relying on a live CDN for fonts or charts.
- Shipping `localhost` URLs in the build.
- A deployment that only works at the repository root.
- Claiming a PDF preserves 3D or interactive charts.
- No offline test before the event.
- A presentation that requires `npm install` on the venue machine.
- Autoplay video or audio that fails silently.
- No backup copy and no recovery plan.

## Reference loading

- `docs/deployment.md` for host-specific steps.
- `docs/presenter-runbook.md` for the on-site checklist.
- `references/frontend-engineering/` for build, caching, and asset strategies.
- `assets/manifest.json` for offline asset verification.

## Hand-off

Return to `presentation-director`: build artifact path, offline test evidence, PDF limitations, hosting URL, and the completed presenter-day checklist. Require a final `visual-qa` pass on the built artifact, not only on the dev server.

## ACQAS compliance

Delivery is not complete until `acqas gate` returns `PASSED` or `PASSED WITH LIMITATIONS` and `acqas report` writes the delivery report. The report's counts come from the manifest, its verdict from the gate, and its limitations from recorded evidence. An offline claim needs an offline test with the network blocked; a PDF claim needs the print layout opened. "Build succeeded" is not a delivery verdict.
