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

/** Resolve a token (following `var(--iai-x)` chains) to a 6-digit hex, or say why not. */
export function resolveHex(
  tokens: TokenMap,
  name: string,
): { ok: true; hex: string } | { ok: false; why: string } {
  let current = name;
  for (let depth = 0; depth < 8; depth++) {
    const value = tokens.get(current);
    if (value === undefined) return { ok: false, why: `${current} is not defined` };
    if (HEX.test(value)) return { ok: true, hex: value };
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

/** The pair list: text 4.5, large or UI 3. Names are `--iai-` tokens without the prefix. */
export function pairList(): readonly ContrastPair[] {
  const pairs: ContrastPair[] = [];
  const add = (fg: string, bg: string, min: number, what: string): void => {
    pairs.push({ fg: `--iai-${fg}`, bg: `--iai-${bg}`, min, what });
  };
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
  pairs: readonly ContrastPair[] = pairList(),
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
