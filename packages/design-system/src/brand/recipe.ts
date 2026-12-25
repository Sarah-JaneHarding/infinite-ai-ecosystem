/**
 * Pure helpers for the vendored Ops brand tokens: parsing, the `version` recipe, the
 * generated theme file and the consistency checks. No file or JSON imports, so
 * `scripts/brand-sync.ts` can use it before the vendored files exist.
 *
 * The recipe is the one in the Ops repository's `docs/BRAND_TOKENS.md`.
 */
import { createHash } from 'node:crypto';

export interface BrandFont {
  readonly family: string;
  readonly stack: string;
}

export interface BrandTokens {
  readonly schema: 1;
  readonly name: string;
  readonly version: string;
  readonly colour: Readonly<Record<string, string>>;
  readonly font: Readonly<Record<string, BrandFont>>;
  readonly radius: Readonly<Record<string, string>>;
}

export interface FontsManifest {
  readonly schema: number;
  readonly fonts: readonly {
    readonly family: string;
    readonly role: string;
    readonly weights: readonly number[];
    readonly licence: string;
    readonly source: string;
    readonly selfHosted: boolean;
  }[];
}

export const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Variable order of the Ops brand.tokens.css; roles not listed here follow, sorted. */
const COLOUR_ORDER = [
  'bg',
  'surface',
  'surfaceRaised',
  'border',
  'borderStrong',
  'text',
  'textSoft',
  'textMuted',
  'textSubtle',
  'primary',
  'primaryText',
  'accent',
  'highlight',
  'success',
  'danger',
] as const;
const FONT_ORDER = ['display', 'body', 'mono'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringMap(value: unknown, what: string): Record<string, string> {
  if (!isRecord(value)) throw new Error(`brand tokens: ${what} must be an object`);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v !== 'string')
      throw new Error(`brand tokens: ${what}.${k} must be a string`);
    out[k] = v;
  }
  return out;
}

/** Validate unknown JSON as BrandTokens (the unknown-plus-parse pattern; no cast). */
export function parseBrand(raw: unknown): BrandTokens {
  if (!isRecord(raw)) throw new Error('brand tokens: expected an object');
  if (raw['schema'] !== 1) throw new Error('brand tokens: schema must be 1');
  const { name, version } = raw;
  if (typeof name !== 'string') throw new Error('brand tokens: name must be a string');
  if (typeof version !== 'string')
    throw new Error('brand tokens: version must be a string');
  const colour = stringMap(raw['colour'], 'colour');
  for (const [role, value] of Object.entries(colour)) {
    if (!HEX.test(value))
      throw new Error(`brand tokens: colour.${role} is not a 6-digit hex`);
  }
  if (!isRecord(raw['font'])) throw new Error('brand tokens: font must be an object');
  const font: Record<string, BrandFont> = {};
  for (const [k, v] of Object.entries(raw['font'])) {
    if (
      !isRecord(v) ||
      typeof v['family'] !== 'string' ||
      typeof v['stack'] !== 'string'
    ) {
      throw new Error(`brand tokens: font.${k} needs a family and a stack`);
    }
    font[k] = { family: v['family'], stack: v['stack'] };
  }
  return {
    schema: 1,
    name,
    version,
    colour,
    font,
    radius: stringMap(raw['radius'], 'radius'),
  };
}

export function parseFontsManifest(raw: unknown): FontsManifest {
  if (!isRecord(raw) || !Array.isArray(raw['fonts'])) {
    throw new Error('fonts manifest: expected an object with a fonts array');
  }
  const fonts = raw['fonts'].map((f: unknown, i: number) => {
    if (
      !isRecord(f) ||
      typeof f['family'] !== 'string' ||
      typeof f['role'] !== 'string' ||
      typeof f['licence'] !== 'string' ||
      typeof f['source'] !== 'string' ||
      typeof f['selfHosted'] !== 'boolean' ||
      !Array.isArray(f['weights']) ||
      !f['weights'].every((w: unknown) => typeof w === 'number')
    ) {
      throw new Error(`fonts manifest: fonts[${i}] is malformed`);
    }
    return {
      family: f['family'],
      role: f['role'],
      licence: f['licence'],
      source: f['source'],
      selfHosted: f['selfHosted'],
      weights: f['weights'].filter((w: unknown): w is number => typeof w === 'number'),
    };
  });
  return { schema: typeof raw['schema'] === 'number' ? raw['schema'] : 0, fonts };
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value).sort()) out[k] = sortKeys(value[k]);
    return out;
  }
  return value;
}

/** First 16 hex characters of SHA-256 over {colour, font, radius}: sorted keys, 2-space JSON, one LF. */
export function brandVersion(b: Pick<BrandTokens, 'colour' | 'font' | 'radius'>): string {
  const text = `${JSON.stringify(sortKeys({ colour: b.colour, font: b.font, radius: b.radius }), null, 2)}\n`;
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}

const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
export const colourVar = (role: string): string => `--iai-${kebab(role)}`;
export const fontVar = (role: string): string => `--iai-font-${kebab(role)}`;
export const radiusVar = (key: string): string => `--iai-radius-${kebab(key)}`;

function orderedColourRoles(b: BrandTokens): string[] {
  const known = COLOUR_ORDER.filter((r) => r in b.colour);
  const rest = Object.keys(b.colour)
    .filter((r) => !(COLOUR_ORDER as readonly string[]).includes(r))
    .sort();
  return [...known, ...rest];
}

/** theme.generated.css: shared font and radius variables at :root, the dark colours under data-theme. */
export function generateThemeCss(b: BrandTokens): string {
  const fonts = [
    ...FONT_ORDER.filter((r) => r in b.font),
    ...Object.keys(b.font)
      .filter((r) => !(FONT_ORDER as readonly string[]).includes(r))
      .sort(),
  ];
  const shared = [
    ...fonts.map((r) => `  ${fontVar(r)}: ${b.font[r]?.stack ?? ''};`),
    ...Object.keys(b.radius)
      .sort()
      .map((k) => `  ${radiusVar(k)}: ${b.radius[k] ?? ''};`),
  ];
  const dark = orderedColourRoles(b).map(
    (r) => `  ${colourVar(r)}: ${b.colour[r] ?? ''};`,
  );
  return [
    `/* Generated by \`pnpm brand:sync\` from brand.tokens.json (version ${b.version}). Do not edit by hand. */`,
    ':root {',
    ...shared,
    '}',
    '',
    "/* The brand's colours are the dark theme. */",
    ":root[data-theme='dark'] {",
    ...dark,
    '}',
    '',
  ].join('\n');
}

export interface CssBlock {
  readonly selector: string;
  readonly decls: readonly (readonly [string, string])[];
}

/** Parse flat CSS blocks (no nesting, no at-rules) into selector plus declarations. */
export function parseCssBlocks(css: string): CssBlock[] {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks: CssBlock[] = [];
  for (const m of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls: [string, string][] = [];
    for (const d of (m[2] ?? '').split(';')) {
      const i = d.indexOf(':');
      if (i > 0) decls.push([d.slice(0, i).trim(), d.slice(i + 1).trim()]);
    }
    blocks.push({ selector: (m[1] ?? '').trim(), decls });
  }
  return blocks;
}

/** Name to value for the --iai-* declarations of a CSS text, across all blocks. */
export function iaiVars(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of parseCssBlocks(css)) {
    for (const [n, v] of block.decls) if (n.startsWith('--iai-')) out.set(n, v);
  }
  return out;
}

/* ---------- checks: each returns a list of problems; empty means it passes ---------- */

export function checkVersion(b: BrandTokens): string[] {
  const actual = brandVersion(b);
  return actual === b.version
    ? []
    : [`version ${b.version} does not recompute (got ${actual})`];
}

export function checkCssHeaderVersion(b: BrandTokens, css: string): string[] {
  const m = /version:\s*([0-9a-f]{16})/.exec(css);
  if (!m) return ['brand.tokens.css has no version in its header comment'];
  return m[1] === b.version
    ? []
    : [`css header version ${m[1] ?? ''} differs from json ${b.version}`];
}

/** Every colour role has its variable with the same value; no --iai-* variable is unexplained. */
export function checkCssMatchesJson(b: BrandTokens, css: string): string[] {
  const problems: string[] = [];
  const vars = iaiVars(css);
  const expected = new Map<string, string>();
  for (const [r, v] of Object.entries(b.colour)) expected.set(colourVar(r), v);
  for (const [r, f] of Object.entries(b.font)) expected.set(fontVar(r), f.stack);
  for (const [k, v] of Object.entries(b.radius)) expected.set(radiusVar(k), v);
  for (const [name, value] of expected) {
    const actual = vars.get(name);
    if (actual === undefined) problems.push(`${name} is missing from the css`);
    else if (actual !== value)
      problems.push(`${name} is ${actual} in the css but ${value} in the json`);
  }
  for (const name of vars.keys()) {
    if (!expected.has(name)) problems.push(`${name} is in the css but not in the json`);
  }
  return problems;
}

export function checkFontsMatch(b: BrandTokens, manifest: FontsManifest): string[] {
  const problems: string[] = [];
  for (const [role, f] of Object.entries(b.font)) {
    const entry = manifest.fonts.find((m) => m.role === role);
    if (!entry) problems.push(`fonts manifest has no ${role} font`);
    else if (entry.family !== f.family) {
      problems.push(
        `${role} font is ${entry.family} in the manifest but ${f.family} in the json`,
      );
    }
  }
  for (const m of manifest.fonts) {
    if (!(m.role in b.font))
      problems.push(`manifest font ${m.family} (${m.role}) is not in the json`);
  }
  return problems;
}

/** No --iai-* name may be declared twice inside one block. */
export function checkNoDuplicateVars(css: string): string[] {
  const problems: string[] = [];
  for (const block of parseCssBlocks(css)) {
    const seen = new Set<string>();
    for (const [n] of block.decls) {
      if (!n.startsWith('--iai-')) continue;
      if (seen.has(n)) problems.push(`${n} is declared twice in ${block.selector}`);
      seen.add(n);
    }
  }
  return problems;
}

/**
 * The generated theme must equal a fresh regeneration, and every variable in it must
 * exist in the vendored reference css with the same value.
 */
export function checkGeneratedTheme(
  b: BrandTokens,
  generated: string,
  referenceCss: string,
): string[] {
  const problems: string[] = [];
  if (generated !== generateThemeCss(b)) {
    problems.push(
      'theme.generated.css differs from a fresh regeneration; run pnpm brand:sync',
    );
  }
  const ref = iaiVars(referenceCss);
  for (const [name, value] of iaiVars(generated)) {
    const r = ref.get(name);
    if (r === undefined) problems.push(`${name} is not in brand.tokens.css`);
    else if (r !== value)
      problems.push(`${name} is ${value} in the theme but ${r} in brand.tokens.css`);
  }
  return [...problems, ...checkNoDuplicateVars(generated)];
}

/* ---------- contrast ---------- */

function luminance(hex: string): number {
  if (!HEX.test(hex)) throw new Error(`not a 6-digit hex colour: ${hex}`);
  const ch = (i: number): number => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(0) + 0.7152 * ch(1) + 0.0722 * ch(2);
}

/** WCAG relative-luminance contrast ratio. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function checkContrast(
  b: BrandTokens,
  pairs: readonly (readonly [string, string])[],
  min = 4.5,
): string[] {
  const problems: string[] = [];
  for (const [fg, bg] of pairs) {
    const f = b.colour[fg];
    const g = b.colour[bg];
    if (f === undefined || g === undefined) {
      problems.push(`${fg} on ${bg}: role missing`);
      continue;
    }
    const ratio = contrastRatio(f, g);
    if (ratio < min)
      problems.push(`${fg} on ${bg} is ${ratio.toFixed(2)}:1, under ${min}:1`);
  }
  return problems;
}
