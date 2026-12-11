import { describe, it, expect } from 'vitest';
import { contrastRatio } from '../src/brand/recipe.js';
import {
  checkPairs,
  darkOnlyNames,
  pairList,
  resolveHex,
  themeTokens,
  type TokenMap,
} from './helpers/theme.js';

const THEMES = ['light', 'dark'] as const;

/** A copy of a theme with some tokens replaced: the failure fixtures. */
function withValues(base: TokenMap, changes: Record<string, string>): TokenMap {
  return new Map([...base, ...Object.entries(changes)]);
}

describe('pair list', () => {
  it('covers text, links, brand colours as text, fills, controls and status', () => {
    const pairs = pairList('light');
    const has = (fg: string, bg: string): boolean =>
      pairs.some((p) => p.fg === `--iai-${fg}` && p.bg === `--iai-${bg}`);
    expect(has('text', 'surface-raised')).toBe(true);
    expect(has('text-muted', 'bg')).toBe(true);
    expect(has('text-subtle', 'surface')).toBe(true);
    expect(has('primary-text', 'primary')).toBe(true);
    expect(has('link', 'bg')).toBe(true);
    expect(has('link-accent', 'bg')).toBe(true);
    expect(has('error-text', 'error-bg')).toBe(true);
    expect(has('focus-ring', 'bg')).toBe(true);
    expect(has('input-border', 'surface')).toBe(true);
    // Text pairs are 4.5:1; only the control boundary, the ring and the dots are 3:1.
    const three = pairs.filter((p) => p.min === 3).map((p) => p.what);
    expect(new Set(three)).toEqual(
      new Set([
        'input border (UI component boundary)',
        'focus ring',
        'status dot on its background',
      ]),
    );
  });
});

describe.each(THEMES)('%s theme contrast', (theme) => {
  const tokens = themeTokens(theme);

  it('resolves every token in the pair list to a hex', () => {
    for (const p of pairList(theme)) {
      expect(resolveHex(tokens, p.fg), `${theme} ${p.fg}`).toMatchObject({ ok: true });
      expect(resolveHex(tokens, p.bg), `${theme} ${p.bg}`).toMatchObject({ ok: true });
    }
  });

  it('meets every pair in the list', () => {
    expect(checkPairs(tokens, pairList(theme))).toEqual([]);
  });

  it('keeps the focus ring and the input border at 3:1 or more on every surface', () => {
    for (const bg of ['--iai-bg', '--iai-surface', '--iai-surface-raised']) {
      const bgHex = resolveHex(tokens, bg);
      for (const fg of ['--iai-focus-ring', '--iai-input-border']) {
        const fgHex = resolveHex(tokens, fg);
        if (!bgHex.ok || !fgHex.ok) throw new Error(`${fg} or ${bg} did not resolve`);
        expect(
          contrastRatio(fgHex.hex, bgHex.hex),
          `${theme} ${fg} on ${bg}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('what the components draw today, and what dark needs instead', () => {
  it('light: white text on every fill the app uses it on, and the amber alias, pass 4.5:1', () => {
    const pairs = pairList('light');
    const white = pairs.filter((p) => p.fg === '#ffffff');
    expect(white.length).toBeGreaterThanOrEqual(15);
    expect(checkPairs(themeTokens('light'), pairs)).toEqual([]);
    expect(
      pairs.some((p) => p.fg === '--iai-warning-text' && p.bg === '--iai-amber'),
    ).toBe(true);
  });

  it('dark: the token pairs a component should use on a brand fill pass 4.5:1', () => {
    const pairs = pairList('dark').filter(
      (p) => p.fg === '--iai-on-fill' || p.fg === '--iai-primary-text',
    );
    expect(pairs.length).toBeGreaterThanOrEqual(10);
    expect(checkPairs(themeTokens('dark'), pairs)).toEqual([]);
  });

  it('dark: the amber alias and the legacy hues as text still pass, as before', () => {
    const pairs = pairList('dark').filter(
      (p) => p.bg === '--iai-amber' || p.what === 'legacy alias as text',
    );
    expect(pairs.length).toBeGreaterThan(8);
    expect(checkPairs(themeTokens('dark'), pairs)).toEqual([]);
  });
});

describe('the light theme is the default and dark is the opt-in', () => {
  it('has the light colours at :root and no dark colour there', () => {
    const light = themeTokens('light');
    expect(light.get('--iai-bg')).toBe('#ffffff');
    expect(light.get('--iai-text')).toBe('#12162a');
    expect(light.get('--iai-text-muted')).toBe('#44506f');
    expect(light.get('--iai-primary')).toBe('#0a6f8f');
    expect(light.get('--iai-accent')).toBe('#4f34d2');
  });

  it('uses the brand dark colours under the dark selector', () => {
    const dark = themeTokens('dark');
    expect(dark.get('--iai-bg')).toBe('#05070F');
    expect(dark.get('--iai-primary')).toBe('#5BC8EC');
    expect(dark.get('--iai-accent')).toBe('#8D6CFF');
  });

  it('redefines every themed token for dark, so no light value leaks into it', () => {
    const light = themeTokens('light');
    const darkNames = darkOnlyNames();
    const themed = [
      'bg',
      'surface',
      'surface-raised',
      'border',
      'border-strong',
      'text',
      'text-soft',
      'text-muted',
      'text-subtle',
      'primary',
      'primary-text',
      'primary-deep',
      'accent',
      'highlight',
      'success',
      'danger',
      'input-border',
      'shadow-sm',
      'shadow-md',
      'shadow-lg',
      ...['success', 'warning', 'error', 'info'].flatMap((s) =>
        ['bg', 'text', 'border', 'dot'].map((part) => `${s}-${part}`),
      ),
    ].map((n) => `--iai-${n}`);
    for (const name of themed) {
      expect(light.has(name), `${name} in light`).toBe(true);
      expect(darkNames.has(name), `${name} in dark`).toBe(true);
    }
  });
});

describe('failure paths: the same checker rejects low contrast', () => {
  const light = themeTokens('light');

  it('rejects a fixture theme with low-contrast text', () => {
    const fixture = withValues(light, { '--iai-text-muted': '#c8cdd8' });
    const problems = checkPairs(fixture);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join('\n')).toContain('--iai-text-muted');
  });

  it('rejects Plasma Cyan as text on white', () => {
    const ratio = contrastRatio('#5BC8EC', '#FFFFFF');
    expect(ratio).toBeGreaterThan(1.8);
    expect(ratio).toBeLessThan(2);
    const fixture = withValues(light, {
      '--iai-link': '#5bc8ec',
      '--iai-primary': '#5bc8ec',
    });
    const problems = checkPairs(fixture);
    expect(
      problems.some((p) => p.includes('--iai-link') && p.includes('on --iai-bg')),
    ).toBe(true);
    expect(
      problems.some((p) => p.includes('--iai-primary') && p.includes('on --iai-bg')),
    ).toBe(true);
  });

  it('rejects the amber alias mapped to the text-safe gold (it is a background under warning text)', () => {
    const fixture = withValues(light, { '--iai-amber': 'var(--iai-highlight)' });
    const problems = checkPairs(fixture, pairList('light'));
    expect(
      problems.some((p) => p.includes('--iai-warning-text') && p.includes('--iai-amber')),
    ).toBe(true);
  });

  it('rejects white text on a Plasma Cyan primary fill', () => {
    const fixture = withValues(light, { '--iai-primary': '#5bc8ec' });
    const problems = checkPairs(fixture, pairList('light'));
    expect(
      problems.some(
        (p) => p.includes('white text on a fill') && p.includes('--iai-primary '),
      ),
    ).toBe(true);
  });

  it('rejects Neural Violet as text on white', () => {
    const fixture = withValues(light, { '--iai-link-accent': '#8d6cff' });
    expect(checkPairs(fixture).some((p) => p.includes('--iai-link-accent'))).toBe(true);
  });

  it('rejects a faint input border and a faint focus ring', () => {
    const fixture = withValues(light, {
      '--iai-input-border': '#d5dbe7',
      '--iai-focus-ring': '#cfe9f3',
    });
    const problems = checkPairs(fixture);
    expect(problems.some((p) => p.includes('input border'))).toBe(true);
    expect(problems.some((p) => p.includes('focus ring'))).toBe(true);
  });

  it('rejects status text that is too close to its background', () => {
    const fixture = withValues(light, { '--iai-warning-text': '#f5b841' });
    expect(checkPairs(fixture).some((p) => p.includes('--iai-warning-text'))).toBe(true);
  });

  it('reports an undefined token and a value that is not a hex, instead of passing', () => {
    const missing = new Map([...light].filter(([name]) => name !== '--iai-text'));
    expect(checkPairs(missing).some((p) => p.includes('--iai-text is not defined'))).toBe(
      true,
    );
    const notHex = withValues(light, { '--iai-text': 'rebeccapurple' });
    expect(checkPairs(notHex).some((p) => p.includes('not a hex'))).toBe(true);
  });

  it('follows var() references and stops on a loop', () => {
    const chain = withValues(light, { '--iai-a': 'var(--iai-b)', '--iai-b': '#112233' });
    expect(resolveHex(chain, '--iai-a')).toEqual({ ok: true, hex: '#112233' });
    const loop = withValues(light, {
      '--iai-a': 'var(--iai-b)',
      '--iai-b': 'var(--iai-a)',
    });
    expect(resolveHex(loop, '--iai-a')).toMatchObject({ ok: false });
  });
});
