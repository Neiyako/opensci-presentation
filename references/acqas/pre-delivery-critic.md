# Pre-delivery Critic

Before delivery, the agent must stop being the builder and review the work as an independent critic whose job is to find defects. "Does it look done?" is not a review. The critic actively searches for the shortcuts in [forbidden-shortcuts.md](forbidden-shortcuts.md) and writes findings to `qa/acqas/<work>/critic.json`.

The critic cannot sign an empty checklist. Every dimension needs at least one concrete probe, and every sign-off cites a screenshot or audit artifact.

## Dimensions and probes

### 1. Function

- Every visible control has a behavior. Click, keyboard-activate and reset each one; record the observed state change.
- Every promised state exists: default, active, empty, error, recovery.
- Every link and hash resolves to a real target.
- No placeholder copy, dead button, disabled primary action without explanation, or "coming soon".
- A declared scene is a scene: canvas present, renderer alive, controls/keys change it. A fallback is labelled as a fallback.
- A declared animation actually advances: frame or pixel delta over time; not just a transition class in source.
- Data shown on screen traces to the source ledger; synthetic data is labelled on the artifact.
- Keyboard path reaches every control and every slide; focus is visible; Escape closes overlays.
- Notes appear only in the presenter/notes surface, never in the audience canvas.

### 2. Visual

- Open every slide/page screenshot. A contact sheet is mandatory; reading filenames is not a review.
- Anti-template: remove the logo and title; could this be any deck? If yes, fail the direction.
- Focal hierarchy: one focal element per page; secondary elements do not compete; no two cards within 10% area unless intentional.
- Layout diversity: no three consecutive pages with the same structure and density; card rects do not repeat without an explicit reason.
- Asset relevance: every image earns its place and matches the content's world; no decorative stock filler.
- Typography: body face fixed, roles respected, no tofu, no unintended fallback, line lengths readable, CJK and Latin planned separately.
- Color: contrast meets the rubric; color is not the only carrier of meaning; background scrim protects copy.
- Occlusion and overflow: no text under chrome, no clipped headings, no element outside the canvas or viewport.
- Rhythm: quiet/standard/dense pages alternate; the ending lands; the opening states the claim.

### 3. Motion

- Ambient: at least one continuous, purposeful environmental motion (or a recorded art-direction reason for stillness). Prove it with a pixel delta over time.
- Content motion: at least one motion tied to the argument (reveal, compare, scale change, structure). A wall of fade-ins fails.
- Interaction motion: pointer, keyboard or touch changes the scene meaningfully; not a decorative parallax only.
- Spatial: Three.js scenes animate and respond; a rotating prop with no question fails.
- Transition: slide changes use the declared transition; skip is explicit; rapid navigation does not stick.
- Pause and reduced motion: global switch works; `prefers-reduced-motion` renders a static final frame; hidden pages stop their loops; returning resumes.
- Teardown: leaving a page removes its canvas/listeners; no orphan animation loop; memory does not grow across two passes.
- Purpose: every motion has a one-line job; remove any motion that cannot state one.

### 4. Engineering

- Duplicate implementations and unused dependencies are named.
- Console: zero errors and zero unhandled rejections on every page/viewport.
- Network: zero failed local requests; no remote dependency in the built artifact.
- Lifecycle: mount/enter/leave/dispose per page; observers, RAF loops, charts, Three.js geometries/materials/textures/renderers disposed.
- Performance: ready and switch budgets, FPS samples, memory after two passes, WebGL context count, mobile behavior.
- Accessibility: focus, semantics, ARIA state, contrast, reduced motion.
- Security: no injected HTML from untrusted content, no secrets, no unsafe external script.
- Reproducibility: the stated build/serve commands work from a clean install; offline build loads.

## Output: `critic.json`

```json
{
  "work": "robotics",
  "reviewedAt": "2026-12-08T12:00:00.000Z",
  "reviewer": "agent-independent-pass",
  "rounds": 2,
  "dimensions": {
    "function": [
      {
        "id": "C-F01",
        "severity": "high",
        "issue": "The obstacle toggle changes aria-pressed but not the scene.",
        "module": "interaction-design",
        "requirementId": "R006",
        "evidence": ["qa/interaction/robotics-sensors-lidar-off.png"],
        "status": "fixed",
        "fix": "Scene reads the toggle state on change; rerun shows the lidar wedge removed.",
        "rerunEvidence": ["qa/interactions.json"]
      }
    ],
    "visual": [],
    "motion": [],
    "engineering": []
  },
  "signOff": {
    "antiTemplate": {
      "verdict": "PASS",
      "note": "Without logo and title the control-room language still reads as this rover.",
      "evidence": ["qa/deck-audit/robotics/01-cover.png"]
    },
    "focalHierarchy": { "verdict": "PASS", "note": "...", "evidence": ["..."] },
    "readingPath": { "verdict": "PASS", "note": "...", "evidence": ["..."] },
    "assetRelevance": { "verdict": "PASS", "note": "...", "evidence": ["..."] },
    "scenePurpose": { "verdict": "PASS", "note": "...", "evidence": ["..."] }
  },
  "probes": {
    "function": [
      {
        "id": "C-P01",
        "probe": "Clicked every visible control on the sampled slides and read state after each.",
        "result": "22/22 controls changed state or pixels; no dead control.",
        "evidence": ["qa/acqas/robotics/interactions.json"]
      }
    ],
    "visual": [],
    "motion": [],
    "engineering": []
  }
}
```

Rules enforced by `acqas gate`:

- All four dimensions present.
- Each dimension records at least one finding or one probe.
- `rounds >= 2`.
- Every finding has an id, severity, evidence, status (`open` / `fixed` / `accepted`).
- Every probe has an id, probe description, result and at least one existing evidence path.
- `open` + (`critical` or `high`) = 0 for `PASSED`.
- `accepted` requires a user-approved limitation in the manifest.
- All five sign-offs present with a verdict and at least one evidence path that exists.
- The critic's `reviewedAt` is newer than the latest source change.
- The critic records a `reviewer` id. When the manifest records a `builder`, the two must differ; a self-signed critic fails the gate.

## Independence

The critic can be the same model, but not the same pass. It must re-open the artifacts, not recall the implementation. It must look for reasons the work fails, not reasons it is fine.

A critic who finds nothing must still record the probes performed. "No defects found" without probes is an unsupported claim and fails validation.
