# Forbidden Shortcuts

These are the ways an agent can deliver less than it claims. Each entry names how the shortcut is detected and what a compliant alternative looks like. `acqas scan` catches the static cases; the browser audits, critic and gate catch the rest.

A finding is not proof of bad intent. It is proof that the artifact needs a check it has not yet passed.

| ID | Shortcut | Detected by | Required response |
| --- | --- | --- | --- |
| F01 | Building before reading the specs | `loading.json` quotes must appear verbatim in the named module files; missing quote = validation error | Load the module, quote the rules, then plan |
| F02 | Filling a fixed template without content analysis | `plan.md` lacks a content-derived direction, tensions or bans; critic anti-template test fails | Write the claim chain and visual direction from the content |
| F03 | Repeated cards used as filler | `deck-audit` duplicate width×height rects; visual audit card checks; critic | Give each card one job and a distinct composition |
| F04 | Irrelevant images filling space | Asset manifest relevance <24 or missing job; critic relevance sign-off | Remove the asset or replace it with a content-bearing one |
| F05 | A CSS gradient sold as a complex dynamic background | Background audit shows fewer layers/material than claimed; motion probe shows no pixel change where motion is claimed | Build the background system, or label it static |
| F06 | A static image sold as a Three.js scene | Perf audit `webglContexts` is 0 while a scene is claimed; no canvas in the scene host | Implement the scene or disclose a fallback scene |
| F07 | A GIF sold as an interactive dynamic system | Interaction test finds no state change; no control, no pointer/keyboard response | Build the interaction, or drop the interactive claim |
| F08 | A button-shaped element with no function | Interaction test: selector present, expected state unchanged; `aria-pressed` never changes; dead-link scan | Wire the behavior, or remove the control |
| F09 | Random particles sold as a meaningful visualization | Scene purpose statement missing; value mapping absent; critic | Map values to geometry and motion; state the question the scene answers |
| F10 | A wall of fade-ins sold as motion design | Motion probe shows only entrance transitions; no continuous ambient or content-linked motion; motion plan is all "fade" | Build the motion plan from the argument; at least one purposeful ambient/content motion |
| F11 | Testing only the cover | Deck audit slide count < declared `pageCount`; screenshots missing; report audit covers one viewport | Audit every slide and both report viewports |
| F12 | Source inspection sold as visual acceptance | Evidence is a `.ts`/`.css` path, a diff, or a build log; no browser artifact | Produce screenshots/audit JSON from a real run |
| F13 | Declaring done without running a browser | No browser evidence with `generatedAt`, browser version and viewport | Run the audit; `NOT_RUN` blocks release |
| F14 | Claiming FPS or performance without measurement | No `qa/perf/<work>.json`; FPS asserted in prose | Run `perf-audit.mjs` or record a documented manual trace |
| F15 | Deleting or downgrading a user requirement | Snapshot diff: missing id, changed priority, changed `sourceQuote`, changed request hash | Restore it, or obtain a user amendment |
| F16 | Silently simplifying scope | Mode `strict` with unrecorded reductions; missing modules; missing assets vs plan | Record the simplification and get approval, or restore the scope |
| F17 | Marking unfinished work complete | `VERIFIED` with missing/stale evidence or missing implementation; `IMPLEMENTED` counted as done by the report | Fix the status; the gate will not count it |
| F18 | Presenting fabricated data as research | No source ledger; synthetic labels absent; critic content sign-off missing | Label synthetic data or replace it with sourced data |
| F19 | Describing planned features as implemented | Implementation path missing for a claimed feature; status `NOT_STARTED`/`IMPLEMENTED` | Implement it or move it to the limitation list |
| F20 | Lowering the test bar to get a pass | Gate thresholds are code; a modified threshold without an amendment is a validation error | Restore the threshold; change it only with user approval |
| F21 | Testing one viewport and generalizing | Deck audit missing 1280×720; report audit missing 390 px | Run the required viewport matrix |
| F22 | Claiming speaker view without exercising it | No presenter evidence; notes missing from presenter; notes leak into the audience canvas | Run the presenter test |
| F23 | Reusing stale evidence after a fix | Evidence mtime older than the newest source file | Rerun the audit after every fix |
| F24 | Self-exempting a requirement | `EXEMPTED` without a user/harness approver, or a MUST exemption by the agent | Restore the requirement, or obtain user approval |

## Static patterns scanned by `acqas scan`

- `lorem ipsum`, `TODO`, `FIXME`, `待补充`, `待填写`, `占位符`, `coming soon`, `placeholder`;
- `href="#"`, `javascript:void(0)`, `onclick="return false"` on a control;
- placeholder image hosts (`placehold.co`, `via.placeholder.com`, `example.com` assets);
- remote fonts, scripts, styles and images (the artifact must run offline);
- `<img>` used inside a declared scene host without a fallback label;
- `.gif` referenced where the manifest claims an interactive system;
- an empty `src` or `alt` on a visible content image;
- a `data-asset-id` referenced but absent from the manifest, or vice versa.

`acqas scan` writes `qa/acqas/<work>/forbidden.json`. A `critical` finding blocks release; a `warning` must be fixed or disclosed with a reason.

## Things that are not shortcuts

- A deliberately static plate in an art-directed work, when the motion plan records why and the artist direction calls for stillness.
- A WebGL fallback scene, when the fallback is implemented, exercised and disclosed.
- A synthetic dataset, when it is labelled on the artifact and in the report.
- Sampling a long report for visual review, when every page is screenshot-audited and the sampling is named.
- A README that says a feature is designed but not verified. Honest disclosure is the opposite of a shortcut.

## Enforcement

- `acqas scan` produces the static findings.
- `acqas-motion.mjs` produces the motion findings.
- `deck-audit.mjs` and `audit-visual.mjs` produce layout/visual findings.
- `perf-audit.mjs` produces performance findings.
- `critic.json` records the human-gate findings.
- `acqas gate` refuses release when a critical finding is open. No document can override it.
