# Anti-Template Design

The default failure mode of AI-generated presentations is not ugliness. It is **statistical averageness**: the slide is assembled from the most frequent patterns in the training distribution, so it looks like every other deck while meaning nothing in particular. This document defines the banned defaults, why they read as generated, and the decision procedure that replaces them.

## 1. Banned defaults

| Pattern | Why it reads as generated | Replacement |
|---|---|---|
| Title + three rounded cards, on every slide | Three cards is the lowest-effort way to imply structure; the content is usually not a triad | Derive structure from the evidence: a sequence, a comparison, a hierarchy, one dominant number, a diagram |
| Left text / right image, every slide | Symmetry removes hierarchy; no element is allowed to dominate | Pick a focal structure (full-bleed, oversized type, data plate) and let the other elements orbit it |
| Purple/blue gradient background everywhere | "Tech" as a color filter, not a content signal | Choose a palette from the subject: paper, mineral, botanical, industrial, cinematic, archival |
| Glassmorphism cards floating over orbs | Frosted blur over gradient blobs is decoration with no informational job | Use translucency only when layering expresses real depth (z-axis, occlusion, spatial computing) |
| Rounded corners + large soft shadows to fake premium | Premium comes from proportion, type, image quality, and restraint — not from CSS effects | Prefer tight corners or none; use one elevation level at most, and only for real overlays |
| A decorative icon beside every heading | Icon sets are a texture, not a language | Use icons only where a glyph communicates faster than a label, and keep one icon family |
| Uniform fade-in for every element | Signals a template, erases rhythm | Match motion to meaning: draw for process, count for magnitude, cut for contrast, reveal for evidence |
| Neon accents to imply "future" | Neon is a genre, not a default | Use luminance, scale, and motion for futuristic register; reserve saturation for one signal |
| Repeating the same header, kicker, footer, page number in the same position | HUD chrome becomes visual noise | Keep one thin, quiet HUD; vary the content zone, not the chrome |
| Centered everything | Centering flattens hierarchy and wastes the grid | Center only for deliberate ceremony (cover, one-line thesis, closing) |

## 2. Why the model defaults there

- **Loss minimization.** Common patterns are safe; unusual compositions risk looking wrong. The model optimizes perceived plausibility, not communication.
- **Structure substitution.** Cards and two-column splits are cheap ways to create the appearance of organization without analyzing relationships.
- **Stylistic monoculture.** "Modern presentation" in the training data collapses to gradient + glass + Inter + rounded cards.
- **No content model.** If you never ask "what is the relationship between these facts?", the only available layouts are lists and grids.

The fix is procedural, not a longer list of prohibitions: force a content-to-form decision before any CSS is written.

## 3. Replacement decision procedure

For every slide, answer in order. Do not skip to step 4.

1. **Narrative job.** What must change in the audience's head? (orient, challenge, prove, explain mechanism, compare, warn, synthesize)
2. **Single claim.** Write it as one declarative sentence. If it needs "and", it is two slides.
3. **Evidence form.** Classify the support:
   - magnitude → number/stat
   - comparison → paired or ranked structure
   - sequence → timeline/process
   - system → architecture/network
   - distribution → chart
   - place → map/section
   - object → image/3D/exploded view
   - argument → quote/derivation
   - contrast → before/after, two-state composition
4. **Focal structure.** Choose the element that owns 40–70% of visual weight. Name it before choosing a grid. If you cannot name it, the slide has no point.
5. **Composition.** Select a layout that serves the focal structure and differs from the previous two slides in *skeleton* (focal position/count), not merely in color.
6. **Type + color roles.** One display voice, one text voice, one label voice; one dominant accent with a job.
7. **Motion.** Add motion only if something changes, accumulates, connects, or transforms. Otherwise use a cut.
8. **Audit.** Run the checklist below.

## 4. Pre-flight checklist

Before rendering a deck, inspect every slide:

- [ ] The single claim is written down and visible in the composition.
- [ ] The focal element is identifiable in under two seconds from a thumbnail.
- [ ] No three consecutive slides share the same skeleton (focal count/position).
- [ ] No slide uses a card grid unless the content is genuinely a set of peers.
- [ ] Every color has a role: ground, text, signal, or data series.
- [ ] Every animation answers "what changes?"; no element animates merely because it exists.
- [ ] Type sizes come from a named scale; no arbitrary in-between sizes.
- [ ] The deck has at least three densities: quiet, standard, dense.
- [ ] Chapter breaks are visually distinct from content slides.
- [ ] Removing all decorative elements leaves the argument intact. If not, the decoration is carrying meaning — make that explicit instead.
- [ ] A human could say what this deck is *about* from any three random slides.

## 5. The "could be any deck" test

Show three random slides with the logo removed. If a viewer cannot infer the subject, industry, and stance, the deck is generic. Fix by making one content-derived choice per slide: a real object, a specific number, a named place, a signature diagram, a subject-specific palette, a typographic voice drawn from the field (journal, blueprint, editorial, terminal).

## 6. Allowed uses of the banned patterns

The banned patterns are not forbidden — they are forbidden **as defaults**. They become valid when the content demands them:

- Three cards: three genuinely co-equal options with no ordering.
- Split layout: a real before/after or cause/effect pairing.
- Glass: a spatial layer stack where translucency communicates occlusion.
- Gradient: a scientific colormap encoding data, or a photographic sky.
- Fade: a quiet transition on a quiet slide, used once in the deck.

State the reason in the slide's source comment when using a banned pattern deliberately.
