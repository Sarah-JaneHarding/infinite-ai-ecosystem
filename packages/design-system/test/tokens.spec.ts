import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  COLORS,
  BRAND_COLORS,
  LEGACY_HUES,
  FONTS,
  SPACE,
  RADIUS,
  MOTION,
  STATUS_COLORS,
  STATUS_COLORS_DARK,
} from '../src/tokens.js';
import { readBrand } from '../src/brand/index.js';
import {
  DARK_SELECTOR,
  GENERATED_CSS,
  TOKENS_CSS,
  declarations,
  themeTokens,
} from './helpers/theme.js';

const brand = readBrand();
const HEX = /^#[0-9a-f]{6}$/i;

const pkgDir = new URL('../', import.meta.url).pathname;
const webSrcDir = new URL('../../../apps/web/src/', import.meta.url).pathname;

function files(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.next') continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (/\.(ts|tsx|css|md|json|mjs|js)$/.test(entry)) out.push(path);
  }
  return out;
}

describe('COLORS (the ratified brand)', () => {
  it('has the brand primary, accent, bg, surface and text from the vendored JSON', () => {
    expect(COLORS.primary).toBe(brand.colour['primary']);
    expect(COLORS.accent).toBe(brand.colour['accent']);
    expect(COLORS.bg).toBe(brand.colour['bg']);
    expect(COLORS.surface).toBe(brand.colour['surface']);
    expect(COLORS.text).toBe(brand.colour['text']);
  });

  it('pins the Ops values the Ecosystem kit adopted on 2026-12-11', () => {
    expect(COLORS.primary).toBe('#5BC8EC');
    expect(COLORS.accent).toBe('#8D6CFF');
    expect(COLORS.text).toBe('#F8FAFC');
    expect(COLORS.textMuted).toBe('#CBD5E1');
    expect(COLORS.textSubtle).toBe('#94A3B8');
  });

  it('carries every vendored colour role, no more and no fewer', () => {
    expect(BRAND_COLORS).toEqual(brand.colour);
  });
});

describe('FONTS (Space Grotesk, Inter, Space Mono)', () => {
  it('names the three brand faces', () => {
    expect(FONTS.display).toContain('Space Grotesk');
    expect(FONTS.body).toContain('Inter');
    expect(FONTS.mono).toContain('Space Mono');
  });

  it('equals the stacks in the vendored JSON, each with a system fallback', () => {
    expect(FONTS.display).toBe(brand.font['display']?.stack);
    expect(FONTS.body).toBe(brand.font['body']?.stack);
    expect(FONTS.mono).toBe(brand.font['mono']?.stack);
    expect(FONTS.display).toContain('system-ui');
    expect(FONTS.body).toContain('system-ui');
    expect(FONTS.mono).toContain('monospace');
  });

  it('matches the font variables the generated theme defines', () => {
    const light = themeTokens('light');
    expect(light.get('--iai-font-display')).toBe(FONTS.display);
    expect(light.get('--iai-font-body')).toBe(FONTS.body);
    expect(light.get('--iai-font-mono')).toBe(FONTS.mono);
  });
});

describe('SPACE', () => {
  it('has 12 rungs in the honest-pixel ladder', () => {
    expect(SPACE).toHaveLength(12);
  });
  it('is strictly ascending', () => {
    for (let i = 1; i < SPACE.length; i++) {
      expect(SPACE[i]).toBeGreaterThan(SPACE[i - 1] as number);
    }
  });
  it('equals the --iai-space-N custom properties', () => {
    const tokens = themeTokens('light');
    SPACE.forEach((px, i) => {
      expect(tokens.get(`--iai-space-${i + 1}`)).toBe(`${px}px`);
    });
  });
});

describe('RADIUS', () => {
  it('has 7 values', () => {
    expect(RADIUS).toHaveLength(7);
  });
  it('is strictly ascending', () => {
    for (let i = 1; i < RADIUS.length; i++) {
      expect(RADIUS[i]).toBeGreaterThan(RADIUS[i - 1] as number);
    }
  });
  it('equals the --iai-radius-* custom properties', () => {
    const tokens = themeTokens('light');
    const names = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', 'full'];
    names.forEach((name, i) => {
      expect(tokens.get(`--iai-radius-${name}`)).toBe(`${RADIUS[i]}px`);
    });
  });
});

describe('MOTION', () => {
  it('fast < base < slow', () => {
    expect(MOTION.fast).toBeLessThan(MOTION.base);
    expect(MOTION.base).toBeLessThan(MOTION.slow);
  });
  it('drift matches brand spec (9000ms)', () => {
    expect(MOTION.drift).toBe(9000);
  });
  it('equals the --iai-duration-* custom properties', () => {
    const tokens = themeTokens('light');
    for (const name of ['fast', 'base', 'slow', 'progress', 'drift'] as const) {
      expect(tokens.get(`--iai-duration-${name}`)).toBe(`${MOTION[name]}ms`);
    }
  });
});

describe('STATUS_COLORS', () => {
  const categories = ['success', 'warning', 'error', 'info'] as const;
  const parts = ['bg', 'text', 'border', 'dot'] as const;

  it('defines all four status categories as hex, for both themes', () => {
    for (const set of [STATUS_COLORS, STATUS_COLORS_DARK]) {
      for (const key of categories) {
        for (const part of parts) expect(set[key][part]).toMatch(HEX);
      }
    }
  });

  it('equals the status custom properties of each theme in tokens.css', () => {
    for (const [theme, set] of [
      ['light', STATUS_COLORS],
      ['dark', STATUS_COLORS_DARK],
    ] as const) {
      const tokens = themeTokens(theme);
      for (const key of categories) {
        for (const part of parts) {
          expect(tokens.get(`--iai-${key}-${part}`), `${theme} ${key}-${part}`).toBe(
            set[key][part],
          );
        }
      }
    }
  });

  it('light: the background is lighter than the text (surface under ink)', () => {
    for (const key of categories) {
      expect(parseInt(STATUS_COLORS[key].bg.slice(1), 16)).toBeGreaterThan(
        parseInt(STATUS_COLORS[key].text.slice(1), 16),
      );
    }
  });

  it('dark: the background is darker than the text', () => {
    for (const key of categories) {
      expect(parseInt(STATUS_COLORS_DARK[key].bg.slice(1), 16)).toBeLessThan(
        parseInt(STATUS_COLORS_DARK[key].text.slice(1), 16),
      );
    }
  });

  it('derives from the brand: warning dot is Spark Gold and error text is Rose in dark', () => {
    expect(STATUS_COLORS_DARK.warning.text.toLowerCase()).toBe(
      brand.colour['highlight']?.toLowerCase(),
    );
    expect(STATUS_COLORS_DARK.error.text.toLowerCase()).toBe(
      brand.colour['danger']?.toLowerCase(),
    );
    expect(STATUS_COLORS_DARK.success.text.toLowerCase()).toBe(
      brand.colour['success']?.toLowerCase(),
    );
    expect(STATUS_COLORS_DARK.info.text.toLowerCase()).toBe(
      brand.colour['primary']?.toLowerCase(),
    );
  });
});

/** The exact names allowed in the legacy block until the components PR empties it. */
const LEGACY_CSS_NAMES = [
  '--iai-amber',
  '--iai-amber-deep',
  '--iai-blue',
  '--iai-blue-deep',
  '--iai-font-title',
  '--iai-green',
  '--iai-green-deep',
  '--iai-indigo',
  '--iai-indigo-deep',
  '--iai-orange',
  '--iai-orange-deep',
  '--iai-red',
  '--iai-red-deep',
  '--iai-teal',
  '--iai-teal-deep',
  '--iai-violet',
  '--iai-violet-deep',
];

const LEGACY_TS_KEYS = [
  'amber',
  'amberDeep',
  'blue',
  'blueDeep',
  'green',
  'greenDeep',
  'indigo',
  'indigoDeep',
  'orange',
  'orangeDeep',
  'red',
  'redDeep',
  'teal',
  'tealDeep',
  'violet',
  'violetDeep',
];

describe('legacy aliases: the components PR must empty this allow-list', () => {
  const marker = 'LEGACY ALIASES (remove in the components PR)';

  function legacyBlockNames(): string[] {
    const at = TOKENS_CSS.indexOf(marker);
    expect(at).toBeGreaterThan(-1);
    expect(TOKENS_CSS.indexOf(marker, at + 1)).toBe(-1);
    const open = TOKENS_CSS.indexOf('{', at);
    // The header comment of the block contains no braces; the block ends at the first '}'.
    const close = TOKENS_CSS.indexOf('}', open);
    const body = TOKENS_CSS.slice(open + 1, close);
    return [...body.matchAll(/(--iai-[a-z0-9-]+)\s*:/g)].map((m) => m[1] ?? '').sort();
  }

  it('legacy css names are exactly the pinned list (the components PR must empty it)', () => {
    expect(legacyBlockNames()).toEqual([...LEGACY_CSS_NAMES].sort());
  });

  it('each legacy name is declared exactly once, in the legacy block', () => {
    const legacy = new Set(LEGACY_CSS_NAMES);
    const outside = declarations(GENERATED_CSS + TOKENS_CSS)
      .map((d) => d.name)
      .filter((name) => legacy.has(name));
    // Each legacy name is declared once in total, and that one is the legacy block's.
    expect(outside.sort()).toEqual([...LEGACY_CSS_NAMES].sort());
  });

  it('legacy aliases point at brand tokens, never at a hex of their own', () => {
    const tokens = themeTokens('light');
    for (const name of LEGACY_CSS_NAMES) {
      const value = tokens.get(name) ?? '';
      expect(value, name).not.toMatch(HEX);
      expect(value, name).toMatch(
        /^(var\(--iai-[a-z-]+\)|color-mix\(.*var\(--iai-[a-z-]+\).*\))$/,
      );
    }
  });

  it('each legacy alias maps to the pinned brand token (amber is a background: the warning background)', () => {
    const expected: Record<string, string> = {
      '--iai-font-title': 'var(--iai-font-display)',
      '--iai-red': 'var(--iai-danger)',
      '--iai-orange': 'var(--iai-highlight)',
      '--iai-amber': 'var(--iai-warning-bg)',
      '--iai-amber-deep': 'var(--iai-warning-border)',
      '--iai-green': 'var(--iai-success)',
      '--iai-teal': 'var(--iai-primary)',
      '--iai-teal-deep': 'var(--iai-primary-deep)',
      '--iai-blue': 'var(--iai-primary)',
      '--iai-blue-deep': 'var(--iai-primary-deep)',
      '--iai-indigo': 'var(--iai-accent)',
      '--iai-violet': 'var(--iai-accent)',
    };
    const tokens = themeTokens('light');
    for (const [name, value] of Object.entries(expected)) {
      expect(tokens.get(name), name).toBe(value);
    }
    // The remaining deep partners darken their base by 30 percent.
    for (const hue of ['red', 'orange', 'green', 'indigo', 'violet']) {
      expect(tokens.get(`--iai-${hue}-deep`), hue).toMatch(
        /^color-mix\(in srgb, var\(--iai-[a-z]+\) 70%, #000000\)$/,
      );
    }
  });

  it('legacy ts keys are exactly the pinned list (the components PR must empty it)', () => {
    expect(Object.keys(LEGACY_HUES).sort()).toEqual([...LEGACY_TS_KEYS].sort());
    for (const value of Object.values(LEGACY_HUES)) expect(value).toMatch(HEX);
  });

  it('COLORS is the brand colours plus only the legacy hues', () => {
    expect(Object.keys(COLORS).sort()).toEqual(
      [...Object.keys(BRAND_COLORS), ...LEGACY_TS_KEYS].sort(),
    );
  });
});

describe('tokens.css structure', () => {
  it('declares no --iai-* name twice under one selector across tokens.css and the generated theme', () => {
    const seen = new Map<string, number>();
    for (const d of declarations(GENERATED_CSS + '\n' + TOKENS_CSS)) {
      const key = `${d.selector} ${d.name}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    const twice = [...seen].filter(([, n]) => n > 1).map(([key]) => key);
    expect(twice).toEqual([]);
  });

  it('the duplicate check does catch a duplicate', () => {
    const css = ':root { --iai-x: 1px; } :root { --iai-x: 2px; }';
    const seen = new Map<string, number>();
    for (const d of declarations(css)) {
      seen.set(`${d.selector} ${d.name}`, (seen.get(`${d.selector} ${d.name}`) ?? 0) + 1);
    }
    expect([...seen.values()].some((n) => n > 1)).toBe(true);
  });

  it('imports the generated theme and not the reference brand.tokens.css', () => {
    expect(TOKENS_CSS).toMatch(/@import\s+'\.\/brand\/theme\.generated\.css'\s*;/);
    expect(TOKENS_CSS).not.toMatch(/@import[^;]*brand\.tokens\.css/);
  });

  it('has light at :root, dark opt-in by attribute, and no OS-driven dark block', () => {
    const rules = TOKENS_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rules).not.toContain('prefers-color-scheme');
    expect(rules).not.toContain("data-theme='light'");
    expect(declarations(TOKENS_CSS).some((d) => d.selector === DARK_SELECTOR)).toBe(true);
  });

  it('removed the spectrum gradient and kept the card lift', () => {
    expect(TOKENS_CSS).not.toContain('.iai-spectrum');
    expect(TOKENS_CSS).toContain('.iai-card-lift');
  });

  it('shadows exist in light and are none in dark', () => {
    const light = themeTokens('light');
    const dark = themeTokens('dark');
    for (const size of ['sm', 'md', 'lg']) {
      expect(light.get(`--iai-shadow-${size}`)).not.toBe('none');
      expect(dark.get(`--iai-shadow-${size}`)).toBe('none');
    }
  });

  it('no longer calls the kit a candidate', () => {
    expect(TOKENS_CSS.toLowerCase()).not.toContain('candidate');
  });

  it('every name tokens.ts mentions exists in the css', () => {
    const ts = readFileSync(new URL('../src/tokens.ts', import.meta.url), 'utf8');
    const defined = new Set(declarations(GENERATED_CSS + TOKENS_CSS).map((d) => d.name));
    const mentioned = [...ts.matchAll(/--iai-[a-z0-9-]+/g)].map((m) => m[0]);
    for (const name of mentioned) expect(defined.has(name), name).toBe(true);
  });

  it('every var(--iai-*) the components and the web app reference exists in the css', () => {
    const defined = new Set(declarations(GENERATED_CSS + TOKENS_CSS).map((d) => d.name));
    const referenced = new Map<string, string>();
    for (const dir of [`${pkgDir}src/components`, webSrcDir]) {
      for (const file of files(dir)) {
        if (!/\.(ts|tsx|css)$/.test(file)) continue;
        for (const m of readFileSync(file, 'utf8').matchAll(/var\((--iai-[a-z0-9-]+)/g)) {
          referenced.set(m[1] ?? '', file);
        }
      }
    }
    expect(referenced.size).toBeGreaterThan(20);
    const missing = [...referenced].filter(([name]) => !defined.has(name));
    expect(missing).toEqual([]);
  });
});

describe('retired brand words', () => {
  // Built from parts so this file does not itself contain the words it forbids.
  const retired = [['Play', 'fair Display'].join(''), ['DM', ' Sans'].join('')];

  it('appear nowhere in packages/design-system or apps/web/src', () => {
    const hits: string[] = [];
    for (const dir of [pkgDir, webSrcDir]) {
      for (const file of files(dir)) {
        if (file.includes(`${sep}node_modules${sep}`)) continue;
        const text = readFileSync(file, 'utf8').toLowerCase();
        for (const word of retired) {
          if (text.includes(word.toLowerCase())) hits.push(`${file}: ${word}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
