# Brand Identity System

**Status: design direction ratified (2026-08-26), implementation deferred to Stage 14.**
Design-system component work remains at Stage 14 (Experience surfaces) per build order.
The tokens below are already in active use throughout the codebase — in the business
package, the web app scaffolding, and all documentation. They are not a draft; they are
what this product already looks like.

The interactive brand identity system (mark, narrative, colour, type, voice, motion) lives
at `docs/brand-identity.html` — open it in a browser for the full animated specification.

**Previous draft (2026-07-31) superseded.** The eight-hue spectrum palette, Playfair
Display typeface, and "Educate · Innovate · Transform" tagline are retired. They were
pasted from an unspecified external source and never implemented; the direction below is
what the product actually uses.

> **Amended 2026-12-11 to follow the Ops brand.** The owner asked for the Ops branding throughout
> the Ecosystem, so the colour and type values below are the Ops values, vendored in
> `packages/design-system/src/brand/` (`pnpm brand:sync`, see `docs/DEV_SETUP.md`). Four values
> changed: Cyan `#2DD4BF` is now Plasma Cyan `#5BC8EC`, Violet `#7C5CFF` is now Neural Violet
> `#8D6CFF`, Text `#E9EDF8` is now `#F8FAFC`, and Muted `#8FA0C2` is now `#CBD5E1` (with
> `#94A3B8` for the subtlest text). **Light is the default theme for the Ecosystem and dark is an
> opt-in** (`data-theme='dark'`); the light palette below is derived from the brand's on-light
> colours and **awaits the owner's confirmation (OQ-065)**, as does whether dark stays.

---

## Mark

The **Lemniscate** — a single continuous cubic bezier path with no start and no end.

```
SVG path (viewBox 0 0 64 32):
M16 8 C 5 8 5 24 16 24 C 27 24 37 8 48 8
       C 59 8 59 24 48 24 C 37 24 27 8 16 8 Z
```

- **Gradient direction:** Violet (`#8D6CFF`) originates at the left loop; Cyan (`#5BC8EC`) closes the right loop. The gradient travels left → right and always moves in this direction. Never reverse it.
- **Convergence point:** The two loops cross at coordinates (32, 16) in the mark's coordinate space — the geometric centre. This is the brand's most structurally significant point; in the animated version, particles from both loops converge here.
- **Animation:** Canvas-based particle system. 36 particles travel the path at slightly variable speeds, leaving luminous trails that shift violet → cyan as they cross the midpoint. A breathing glow (0.7 Hz) pulses the path. A radial ripple emanates from (32, 16). See `docs/brand-identity.html` for the full specification and `apps/web` for the eventual component.
- **Wordmark:** `INFINITE` in regular weight + `AI` with the gradient applied. Space Grotesk 700, letter-spacing 0.12em, all caps. Never break across two lines.
- **Tagline:** "AI drafts. The teacher decides. Always." — not a marketing line, a product law.
- **Clear space:** Mark height on all four sides, minimum. Minimum display width: 80 px. Below 80 px, use wordmark only.

## Colour system

Tokens are named by role. All surfaces derive from these; no colour is invented at component
level. The dark column is the brand as vendored (Ops `brand.tokens.json`, version
`75b604bbd6368008`); the light column is the Ecosystem's derived default theme (2026-12-11, awaiting
the owner's confirmation, OQ-065). CSS names are `--iai-<role>` in kebab case.

| Role             | Dark (brand)            | Light (default)           | Use                                                     |
| ---------------- | ----------------------- | ------------------------- | ------------------------------------------------------- |
| bg (Ink)         | `#05070F` Deep Space    | `#FFFFFF`                 | Primary ground. Every surface rests on this.            |
| surface          | `#0C1224` Midnight      | `#F4F6FA`                 | Card surface, one step off the ground.                  |
| surfaceRaised    | `#0B132B`               | `#ECF0F7`                 | Nested panels.                                          |
| border           | `#1E293B`               | `#D5DBE7`                 | Dividers. Not a control boundary.                       |
| borderStrong     | `#334155`               | `#AEB8CC`                 | Stronger dividers. Not a control boundary.              |
| text             | `#F8FAFC`               | `#12162A` (inkLight)      | Primary text.                                           |
| textSoft         | `#E2E8F0`               | `#262C47`                 | Body text one step down.                                |
| textMuted        | `#CBD5E1`               | `#44506F` (mutedLight)    | Secondary text, labels, captions.                       |
| textSubtle       | `#94A3B8`               | `#566282`                 | Tertiary text, placeholders.                            |
| primary (Cyan)   | `#5BC8EC` Plasma Cyan   | `#0A6F8F` (cyanOnLight)   | Brand primary: links, primary buttons. Gradient close.  |
| primaryText      | `#05070F`               | `#FFFFFF`                 | Text on a primary fill.                                 |
| accent (Violet)  | `#8D6CFF` Neural Violet | `#4F34D2` (violetOnLight) | Brand accent. Gradient origin.                          |
| highlight (Gold) | `#F5B841` Spark Gold    | `#8A5700`                 | Human moment. Ratification. Teacher decision confirmed. |
| success          | `#34D399`               | `#0B7A52`                 | Confirmed, healthy.                                     |
| danger (Rose)    | `#FB7185`               | `#C0243F`                 | Risk. Safeguarding. Never decorative.                   |
| inputBorder      | `#64748B`               | `#6B7894`                 | Control boundary (3:1 against every surface).           |
| focusRing        | primary                 | primary                   | 2 px focus ring (3:1 against every surface).            |

**Bright fills, both themes.** Plasma Cyan `#5BC8EC`, Neural Violet `#8D6CFF` and Spark Gold
`#F5B841` are fills and accents behind dark text (`#12162A`, `--iai-on-fill`) and never text on a
light page: Plasma Cyan on white is 1.9:1. On light, the text-safe `primary` and `accent` above are
used for links and primary text.

**Status.** Success is the brand green, warning Spark Gold, error Rose, info the Plasma Cyan
family, each with background, text, border and dot per theme. Text on its own background is at
least 4.5:1. Colour is never the only signal: every status shows a word or an icon.

**Contrast rule.** Text pairs are at least 4.5:1 and control boundaries and the focus ring at
least 3:1, in both themes, computed from the tokens by `packages/design-system/test/theme-contrast.spec.ts`.

**The Brand Arc** — `linear-gradient(90deg, #8D6CFF, #5BC8EC)` — is reserved for the mark, primary CTAs, and key data moments. Do not apply it to decorative borders or background fills where it would lose its signal value.

## Typography

Three typefaces, as in the Ops brand. No others are permitted.

| Role    | Face          | Weights in use     | Use                                |
| ------- | ------------- | ------------------ | ---------------------------------- |
| Display | Space Grotesk | 500, 600, 700      | Headings, wordmark, section labels |
| Body    | Inter         | 400, 500, 600, 700 | Body, UI, captions, data           |
| Mono    | Space Mono    | 400, 700           | Code, identifiers, figures         |

Source: Google Fonts, SIL OFL 1.1 (approved 2026-12-11). Declare full fallback stacks (`system-ui, sans-serif`).

**Type scale** (clamp-based; Stage 14 will formalise as CSS custom properties):

| Step    | Expression                     | Notes                        |
| ------- | ------------------------------ | ---------------------------- |
| Hero    | `clamp(2.6rem, 7vw, 6rem)`     | Space Grotesk 700, ls −.03em |
| H1      | `clamp(1.9rem, 4vw, 3rem)`     | Space Grotesk 700            |
| H2      | `clamp(1.2rem, 2.5vw, 1.6rem)` | Space Grotesk 600            |
| Body    | `1rem / 1.75`                  | Inter 400, max-width 62ch    |
| Eyebrow | `.65rem / .2em ls / uppercase` | Inter 600, Gold              |
| Caption | `.73rem / .04em ls`            | Inter 400, Muted             |

## Voice

**Core principle:** Plain, warm, honest. Write for the teacher reading at 6am who has not yet had coffee.

**Personality axes** (of five, closest to left):

- Warm ↔ Clinical → 25 % toward Clinical
- Plain ↔ Technical → 30 % toward Technical
- Hopeful ↔ Cautious → 40 % toward Cautious (ground every claim)
- Permanent ↔ Adaptive → 45 % (memory endures; approach evolves)

**Five writing rules:**

1. Name things by what they do, not what they are.
2. AI suggests; the teacher decides — state this, imply it, never contradict it.
3. Cite the evidence: PIRLS 2021, CAPS section, SIAS process step. Uncited claims are not made.
4. Use ecosystem language: soil, roots, seasons, habitats, harvest. It maps to the architecture.
5. Never claim learner outcomes until an independent randomised evaluation is published.

**Tagline hierarchy:**

- Product law: "AI drafts. The teacher decides. Always."
- Brand promise: "Evidence. System. Capacity — working together."
- Origin: "Fix the soil, not the buckets."

## Motion language

- **Continuous:** The lemniscate never stops. Loops are seamless.
- **Breathing:** Glow pulses at ~0.7 Hz — the resting breath rate. Never faster.
- **Gradient-directional:** Particles travel violet → cyan. Counter-flow is never decorative.
- **Reduced motion:** `prefers-reduced-motion` respected at all times; the static mark is always sufficient.

---

_Previous draft content (eight-hue spectrum, Playfair Display, Space Mono, Dashboard HTML sketch) removed 2026-08-26 — it was never implemented and the direction is superseded._

---

## Dashboard HTML sketch

Unstyled structure only — no CSS is defined anywhere for the `iai-*` classes below, so this
renders as plain HTML until (if) Stage 14 builds the actual stylesheet.

```html
<div class="infinite-ai-container">
  <header class="iai-header">
    <h1 class="iai-title">INFINITE-AI | Build Guide & Ecosystem Audit</h1>
    <p class="iai-subtitle">Production-Ready System Output</p>
  </header>
  <section class="iai-section">
    <h2 class="iai-heading">1. Input Analysis</h2>
    <p class="iai-body">
      Interpret and analyse all uploaded files. Extract structure, metadata, and ecosystem
      relationships.
    </p>
  </section>
  <section class="iai-section">
    <h2 class="iai-heading">2. Ecosystem Audit</h2>
    <ul class="iai-list">
      <li>Inventory of existing assets</li>
      <li>Readiness classification</li>
      <li>Recommendations (keep / refine / repurpose / discard)</li>
    </ul>
  </section>
  <section class="iai-section">
    <h2 class="iai-heading">3. Comprehensive Build Guide</h2>
    <p class="iai-body">
      Architecture overview, module instructions, integration points, and design system
      standards.
    </p>
  </section>
  <section class="iai-section">
    <h2 class="iai-heading">4. Step-by-Step Build Plan</h2>
    <ul class="iai-list">
      <li>Phases & sub-phases</li>
      <li>Task breakdowns</li>
      <li>Dependencies & workflows</li>
    </ul>
  </section>
  <section class="iai-section">
    <h2 class="iai-heading">5. Production Roadmap</h2>
    <ul class="iai-list">
      <li>Milestones & timelines</li>
      <li>Risk analysis</li>
      <li>Launch sequence</li>
    </ul>
  </section>
  <footer class="iai-footer">
    <p class="iai-footer-text">
      INFINITE-AI Design System • Brand Kit Embedded • Dashboard Ready
    </p>
  </footer>
</div>
```

## What was deliberately left out of this file

The source document also included a "SUPER-PROMPT / SYSTEM DIRECTIVE," a "Multi-Agent
Orchestration Engine" system prompt, a "Developer Prompt" for internal tooling, and a
reusable "Build Cycle Template" (input analysis → ecosystem audit → build guide → build
plan → roadmap → brand enforcement → deliverables). Those describe a generic prompt-
engineering workflow for producing brand-compliant documents via a different, unspecified
AI system — they are not instructions for this repository and are not reproduced here.
This repository already has its own equivalents that are ratified and in use:
`INFINITEAI_BUILD_MANUAL.md` for the build plan, `docs/STAGE_LOG.md` for the audit trail,
and `docs/OPEN_QUESTIONS.md` for what is still undecided.

The marketing site draft is archived at `docs/marketing/educators-ecosystem/` (not served; see its README and OQ-042).
