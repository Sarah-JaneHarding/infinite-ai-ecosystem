/**
 * Test helpers: read the two CSS files the app loads (tokens.css and the generated brand
 * theme), build each theme's token map, resolve tokens to hex, and check a pair list.
 * The checking function is pure, so the failure fixtures call the same code as the real themes.
 */
import { readFileSync } from 'node:fs';
import { parseCssBlocks, contrastRatio } from '../../src/brand/recipe.js';

const srcDir = new URL('../../src/', import.meta.url);

/** Drop comments and `@import` lines so the flat block parser sees only rules. */
function stripped(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '');
}

export const TOKENS_CSS = readFileSync(new URL('tokens.css', srcDir), 'utf8');
export const GENERATED_CSS = readFileSync(
  new URL('brand/theme.generated.css', srcDir),
  'utf8',
);

export const LIGHT_SELECTOR = ':root';
export const DARK_SELECTOR = ":root[data-theme='dark']";

export type ThemeName = 'light' | 'dark';
export type TokenMap = ReadonlyMap<string, string>;

/** Every `--iai-*` declaration, per selector, with duplicates kept so they can be found. */
export function declarations(css: string): { selector: string; name: string }[] {
  const out: { selector: string; name: string }[] = [];
  for (const block of parseCssBlocks(stripped(css))) {
    for (const [name] of block.decls) {
      if (name.startsWith('--iai-')) out.push({ selector: block.selector, name });
    }
  }
  return out;
}

function collect(css: string, selector: string, into: Map<string, string>): void {
  for (const block of parseCssBlocks(stripped(css))) {
    if (block.selector !== selector) continue;
    for (const [name, value] of block.decls) {
      if (name.startsWith('--iai-')) into.set(name, value);
    }
  }
}

/** The tokens in force for a theme: `:root` values, overlaid by the dark selector for dark. */
export function themeTokens(
  theme: ThemeName,
  files: readonly string[] = [GENERATED_CSS, TOKENS_CSS],
): TokenMap {
  const map = new Map<string, string>();
  for (const css of files) collect(css, LIGHT_SELECTOR, map);
  if (theme === 'dark') for (const css of files) collect(css, DARK_SELECTOR, map);
  return map;
}

/** Names declared under the dark selector only. */
export function darkOnlyNames(
  files: readonly string[] = [GENERATED_CSS, TOKENS_CSS],
): Set<string> {
  const map = new Map<string, string>();
  for (const css of files) collect(css, DARK_SELECTOR, map);
  return new Set(map.keys());
}

const HEX = /^#[0-9a-f]{6}$/i;
const VAR = /^var\((--iai-[a-z0-9-]+)\)$/;
const MIX =
  /^color-mix\(in srgb, (var\(--iai-[a-z0-9-]+\)|#[0-9a-f]{6}) (\d+)%, #000000\)$/i;

function darken(hex: string, keepPercent: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number): string =>
    Math.round((((n >> shift) & 255) * keepPercent) / 100)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

/** Resolve a token (following `var(--iai-x)` chains) to a 6-digit hex, or say why not. */
export function resolveHex(
  tokens: TokenMap,
  name: string,
): { ok: true; hex: string } | { ok: false; why: string } {
  if (HEX.test(name)) return { ok: true, hex: name };
  let current = name;
  for (let depth = 0; depth < 8; depth++) {
    const value = tokens.get(current);
    if (value === undefined) return { ok: false, why: `${current} is not defined` };
    if (HEX.test(value)) return { ok: true, hex: value };
    const mix = MIX.exec(value);
    if (mix?.[1] !== undefined && mix[2] !== undefined) {
      const base = resolveHex(
        tokens,
        mix[1].startsWith('#') ? mix[1] : mix[1].slice(4, -1),
      );
      return base.ok ? { ok: true, hex: darken(base.hex, Number(mix[2])) } : base;
    }
    const ref = VAR.exec(value);
    if (ref?.[1] === undefined) {
      return { ok: false, why: `${current} is "${value}", not a hex or a var()` };
    }
    current = ref[1];
  }
  return { ok: false, why: `${name} is a reference loop` };
}

export interface ContrastPair {
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
  readonly what: string;
}

const SURFACES = ['bg', 'surface', 'surface-raised'] as const;
const STATUSES = ['success', 'warning', 'error', 'info'] as const;

const WHITE = '#ffffff';
/** Fills the app draws behind literal white text today (primary, accent, status and legacy aliases). */
const WHITE_FILLS = [
  'primary',
  'primary-deep',
  'accent',
  'success',
  'danger',
  'blue',
  'blue-deep',
  'green',
  'green-deep',
  'red',
  'red-deep',
  'orange',
  'orange-deep',
  'violet',
  'violet-deep',
  'teal',
  'indigo',
] as const;

/**
 * The pair list: text 4.5, large or UI 3. Names are `--iai-` tokens without the prefix.
 * `light` adds the pairs the components draw today (literal white on a fill); in dark those
 * fail and are recorded in OQ-065, so dark has the token pairs a component should use instead.
 */
export function pairList(theme: ThemeName = 'light'): readonly ContrastPair[] {
  const pairs: ContrastPair[] = [];
  const add = (fg: string, bg: string, min: number, what: string): void => {
    pairs.push({
      fg: fg.startsWith('#') ? fg : `--iai-${fg}`,
      bg: `--iai-${bg}`,
      min,
      what,
    });
  };
  // How the app uses these today: the amber alias as a background under warning text, and the
  // retired hues as text on the page or a surface.
  add('warning-text', 'amber', 4.5, 'warning text on the amber alias (banners, chips)');
  for (const hue of ['red', 'blue', 'green', 'orange', 'violet']) {
    for (const bg of ['bg', 'surface'] as const)
      add(hue, bg, 4.5, 'legacy alias as text');
  }
  if (theme === 'light') {
    for (const fill of WHITE_FILLS) add(WHITE, fill, 4.5, 'white text on a fill');
  } else {
    for (const fill of [
      'primary',
      'primary-deep',
      'accent',
      'success',
      'danger',
      'highlight',
    ]) {
      add(
        'on-fill',
        fill,
        4.5,
        'dark text on a brand fill (the pair components should use)',
      );
    }
    for (const fill of ['primary', 'accent', 'success', 'danger', 'highlight']) {
      add('primary-text', fill, 4.5, 'brand primaryText on a brand fill');
    }
  }
  for (const fg of ['text', 'text-soft', 'text-muted', 'text-subtle']) {
    for (const bg of SURFACES) add(fg, bg, 4.5, 'text');
  }
  for (const fg of ['link', 'link-accent']) {
    for (const bg of SURFACES) add(fg, bg, 4.5, 'link');
  }
  for (const fg of ['primary', 'accent', 'highlight', 'success', 'danger']) {
    for (const bg of ['bg', 'surface'] as const) add(fg, bg, 4.5, 'brand colour as text');
  }
  add('primary-text', 'primary', 4.5, 'text on the primary fill');
  add('primary-text', 'primary-deep', 4.5, 'text on the primary hover fill');
  for (const fill of ['fill-cyan', 'fill-violet', 'fill-gold']) {
    add('on-fill', fill, 4.5, 'text on a bright brand fill');
  }
  for (const bg of SURFACES) {
    add('input-border', bg, 3, 'input border (UI component boundary)');
    add('focus-ring', bg, 3, 'focus ring');
  }
  for (const s of STATUSES) {
    add(`${s}-text`, `${s}-bg`, 4.5, 'status text on its background');
    add(`${s}-dot`, `${s}-bg`, 3, 'status dot on its background');
  }
  return pairs;
}

/** Check a pair list against a token map. Returns problems; empty means every pair passes. */
export function checkPairs(
  tokens: TokenMap,
  pairs: readonly ContrastPair[] = pairList('light'),
): string[] {
  const problems: string[] = [];
  for (const p of pairs) {
    const fg = resolveHex(tokens, p.fg);
    const bg = resolveHex(tokens, p.bg);
    if (!fg.ok) {
      problems.push(`${p.fg}: ${fg.why}`);
      continue;
    }
    if (!bg.ok) {
      problems.push(`${p.bg}: ${bg.why}`);
      continue;
    }
    const ratio = contrastRatio(fg.hex, bg.hex);
    if (ratio < p.min) {
      problems.push(
        `${p.what}: ${p.fg} ${fg.hex} on ${p.bg} ${bg.hex} is ${ratio.toFixed(2)}:1, needs ${p.min}:1`,
      );
    }
  }
  return problems;
}
