/**
 * Design token constants. The brand colours and fonts come from the vendored Ops brand tokens
 * (`./brand/brand.tokens.json`); the scales and the status colours are the Ecosystem's own and
 * match `tokens.css` (a test compares them).
 *
 * The JSON is imported directly, not through `./brand/index`: that module pulls in `node:crypto`
 * (for the version check), which must not reach the browser bundle through this file.
 */
import brand from './brand/brand.tokens.json';

/** The brand's semantic colour roles (the dark theme's values). */
export type BrandColourRole = keyof typeof brand.colour;

/**
 * The brand's semantic colours as vendored (the dark theme's values; the light theme's
 * values are in `tokens.css`).
 */
export const BRAND_COLORS: Readonly<Record<BrandColourRole, string>> = brand.colour;

// ── LEGACY (remove in the components PR) ─────────────────────────────────────
// The retired eight hues, kept unchanged only because apps/web/src/app/sign-in/page.tsx
// still draws its mark from COLORS.red, COLORS.blue and COLORS.violet. The next PR migrates
// that page, then deletes this section; test/tokens.spec.ts pins the exact key list.
export const LEGACY_HUES = {
  red: '#e4483f',
  redDeep: '#b11d15',
  orange: '#f2811f',
  orangeDeep: '#b45706',
  amber: '#f5b400',
  amberDeep: '#a77a00',
  green: '#2fae66',
  greenDeep: '#1e7845',
  teal: '#159e94',
  tealDeep: '#0c6e67',
  blue: '#1565c0',
  blueDeep: '#0d47a1',
  indigo: '#4a4fc4',
  indigoDeep: '#2b2f8d',
  violet: '#7b2fbe',
  violetDeep: '#5c1fa3',
} as const;
// ── end LEGACY ───────────────────────────────────────────────────────────────

/** The brand's semantic colours, plus the legacy hues until the components PR removes them. */
export const COLORS = { ...BRAND_COLORS, ...LEGACY_HUES } as const;

export const FONTS = {
  display: brand.font.display.stack,
  body: brand.font.body.stack,
  mono: brand.font.mono.stack,
} as const;

export const SPACE = [2, 3, 4, 5, 9, 11, 13, 15, 18, 22, 26, 32] as const;

export const RADIUS = [6, 9, 12, 16, 18, 24, 30] as const;

export const MOTION = {
  fast: 140,
  base: 200,
  slow: 250,
  progress: 800,
  drift: 9000,
} as const;

/**
 * Semantic status palette for the default (light) theme: success is the brand green, warning
 * Spark Gold, error Rose, info the Plasma Cyan family. Each equals the matching custom
 * property (success bg, text, border and dot, and so on) in `tokens.css`.
 */
export const STATUS_COLORS = {
  success: { bg: '#e6f7f0', text: '#0b6b49', border: '#a7e3cb', dot: '#12805c' },
  warning: { bg: '#fef4dc', text: '#7a4e00', border: '#f5d48a', dot: '#b7791f' },
  error: { bg: '#ffe9ed', text: '#b4233f', border: '#fdb6c2', dot: '#d6334f' },
  info: { bg: '#e3f4fb', text: '#0a6f8f', border: '#a9ddf0', dot: '#1f8fb5' },
} as const;

/** The same four categories for the dark theme (`:root[data-theme='dark']`). */
export const STATUS_COLORS_DARK = {
  success: { bg: '#0a2a22', text: '#34d399', border: '#14604a', dot: '#34d399' },
  warning: { bg: '#2b2108', text: '#f5b841', border: '#6b4e0b', dot: '#f5b841' },
  error: { bg: '#2e1019', text: '#fb7185', border: '#7a2236', dot: '#fb7185' },
  info: { bg: '#0b2530', text: '#5bc8ec', border: '#1d5f7a', dot: '#5bc8ec' },
} as const;
