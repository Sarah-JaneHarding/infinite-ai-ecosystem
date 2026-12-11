# @infinite-ai/design-system

Design tokens, components, and the infinity mark — the shared visual language behind
`apps/web`'s role-scoped UIs.

## What's here

- `tokens.css` — the CSS custom properties. **Light is the default theme** (`:root`); **dark is
  the opt-in** (`data-theme='dark'` on the root element); there is no OS-driven dark. It imports
  `brand/theme.generated.css` (the brand's dark colours, fonts and card radius) and adds the light
  colours, status colours, input border, focus ring and the space, radius, shadow and motion
  scales. Contrast is tested for both themes (`test/theme-contrast.spec.ts`). One block,
  "LEGACY ALIASES (remove in the components PR)", still maps the retired hue names.
- `tokens.ts` — `COLORS` and `BRAND_COLORS` (the brand roles, read from the vendored JSON),
  `FONTS` `{ display, body, mono }` (Space Grotesk, Inter, Space Mono), `SPACE`, `RADIUS`,
  `MOTION`, `STATUS_COLORS` (light) and `STATUS_COLORS_DARK`. `LEGACY_HUES` (merged into `COLORS`)
  stays until the components PR; the light palette awaits the owner's confirmation (OQ-065).
  `apps/web` loads `tokens.css`, so the app is light by default from merge; the components and
  web migration follow and this change should not ship to users without it.
- `components/` — `InfinityMark`, `Button`, `Card`/`ModularCard`, `Badge`, `StatusPill`. **Token only**:
  no hex literal, no Tailwind default-palette class and no retired hue token (`test/components-tokens-only.spec.ts`
  scans the five files). A filled surface uses `--iai-primary-text` for its text, which passes 4.5:1 in both themes.
  `InfinityMark` draws the BRAND_KIT lemniscate (one path, `0 0 64 32`, stroke from `--iai-accent` to `--iai-primary`,
  `size` is the width, a unique gradient id per instance); wordmark and clear space are the page's concern.
  `ModularCard` has a neutral `--iai-surface` header with a 3 px accent line chosen by the `accent` prop
  (`CardAccent`: `'primary' | 'accent' | 'highlight' | 'success' | 'danger' | 'muted'`, default `'primary'`; it replaces
  the old `hue` prop). The role's name is always text (eyebrow and title), never colour alone; the per-role accent is
  `ROLE_ACCENT` in `apps/web/src/lib/roles.ts`. The render tests are in `apps/web/tests/unit/design-system-components.spec.ts`
  (they need `react-dom`, which the app has and this package does not).
- `brand/` — the Ops brand tokens, vendored by `pnpm brand:sync` (a byte copy; do not edit by
  hand), `theme.generated.css` generated from them, and `readBrand()` / `brandVersion()`. Checked
  by `test/brand-vendored.spec.ts`. `tokens.css` imports `theme.generated.css`, not `brand.tokens.css`
  (the reference copy).

## Where it fits

L8 (experience surfaces) in the `CLAUDE.md` architecture. `apps/web` is this package's
only consumer today — every role-scoped page composes its UI from these tokens and
components rather than defining its own colours or spacing.

## Running its tests

```bash
pnpm --filter @infinite-ai/design-system test
```

Unit tier only (token values, the two themes' contrast, and component export shape) — no browser or visual-regression
tier exists yet for this package.
