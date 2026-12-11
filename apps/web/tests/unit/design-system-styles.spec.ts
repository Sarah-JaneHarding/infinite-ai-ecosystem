import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, it, expect } from 'vitest';

// Found by looking at the running app in a browser: every ModularCard showed an emoji and a
// status chip but no title. The header was white text on a gradient, and the gradient classes
// lived in `packages/design-system`. Tailwind v4 only scans the app it is run from, so those
// classes were never generated, the header had no background, and white-on-white made the
// title invisible. Unit tests could not see it: the markup was right, the stylesheet was not.
//
// The gradient is retired (Phase 2 re-skin, ruling 5): the card header is a neutral surface
// with an accent line, and the components use only `var(--iai-*)` tokens. The same hazard
// remains in a new form, so this compiles the app's real stylesheet and asks whether the
// classes the components use are in it, and whether the tokens those classes read are defined.
const cssPath = fileURLToPath(new URL('../../src/app/globals.css', import.meta.url));
const dsDir = fileURLToPath(
  new URL('../../../../packages/design-system/src/', import.meta.url),
);

async function compile(): Promise<string> {
  const css = readFileSync(cssPath, 'utf8');
  const result = await postcss([tailwindcss()]).process(css, { from: cssPath });
  return result.css;
}

const componentFiles = ['Button', 'Card', 'Badge', 'StatusPill', 'InfinityMark'].map(
  (n) => join(dsDir, 'components', `${n}.tsx`),
);
const source = (path: string): string => readFileSync(path, 'utf8');
const cardSource = source(join(dsDir, 'components', 'Card.tsx'));

// A retired hue token: the eight hues and their -deep partners.
const RETIRED_HUE =
  /--iai-(?:red|blue|green|amber|orange|violet|teal|indigo)(?:-deep)?\b/;
const HEX = /#[0-9a-fA-F]{3,8}\b/;

/** Every `--iai-*` name declared in the two CSS files the app loads (and the one it imports). */
function definedTokens(): Set<string> {
  const out = new Set<string>();
  for (const file of [
    join(dsDir, 'tokens.css'),
    join(dsDir, 'brand', 'theme.generated.css'),
  ]) {
    for (const m of source(file).matchAll(/(--iai-[a-z0-9-]+)\s*:/g)) out.add(m[1] ?? '');
  }
  return out;
}

/** Every `var(--iai-*)` the five components reference. */
function referencedTokens(): string[] {
  const out = new Set<string>();
  for (const f of componentFiles) {
    for (const m of source(f).matchAll(/var\((--iai-[a-z0-9-]+)/g)) out.add(m[1] ?? '');
  }
  return [...out].sort();
}

/** The names in `referenced` that are not in `defined`. */
function undefinedTokens(referenced: readonly string[], defined: ReadonlySet<string>) {
  return referenced.filter((n) => !defined.has(n));
}

/** A Tailwind arbitrary-value class as it appears escaped in compiled CSS. */
const selector = (utility: string): string =>
  `.${utility.replace(/[[\]():]/g, (c) => `\\${c}`)}`;

// Not a directory walk of apps/web: a one-level helper keeps the unit independent of the app.
function listTsx(dir: string): string[] {
  return readdirSync(dir)
    .map((n) => join(dir, n))
    .filter((p) => statSync(p).isFile() && p.endsWith('.tsx'));
}

describe('the design-system components, read as text', () => {
  it('finds the five component files and the tokens they use (guards the test itself)', () => {
    expect(componentFiles).toHaveLength(5);
    expect(listTsx(join(dsDir, 'components'))).toHaveLength(5);
    expect(referencedTokens().length).toBeGreaterThanOrEqual(15);
  });

  it('Card.tsx has no hex literal, no gradient class and no retired hue token', () => {
    expect(cardSource).not.toMatch(HEX);
    expect(cardSource).not.toMatch(RETIRED_HUE);
    expect(cardSource).not.toMatch(/\b(?:from|to|via)-\[|bg-gradient/);
    expect(cardSource).not.toContain('text-white');
  });

  it('every var(--iai-*) the five components reference is defined in the token CSS', () => {
    const missing = undefinedTokens(referencedTokens(), definedTokens());
    expect(missing, `undefined tokens: ${missing.join(', ')}`).toEqual([]);
  });

  it('the cross-check can fail (failure fixtures)', () => {
    expect(undefinedTokens(['--iai-no-such-token'], definedTokens())).toEqual([
      '--iai-no-such-token',
    ]);
    expect('from-[#159e94]').toMatch(HEX);
    expect('var(--iai-teal-deep)').toMatch(RETIRED_HUE);
    expect('var(--iai-primary-deep)').not.toMatch(RETIRED_HUE);
  });
});

describe('the compiled stylesheet', () => {
  it('contains the classes for every token the components read', async () => {
    const out = await compile();
    // Each class the components name that carries a token, read from the files themselves so
    // a new class is covered without touching this test.
    const classes = new Set<string>();
    for (const f of componentFiles) {
      for (const m of source(f).matchAll(
        /(?<![\w-])((?:[a-z-]+:)?[a-z-]+-\[var\(--iai-[a-z0-9-]+\)\])/g,
      )) {
        // The variant prefix (hover:, focus-visible:) stays part of the class.
        classes.add(m[1] ?? '');
      }
    }
    expect(classes.size).toBeGreaterThanOrEqual(25);
    const missing = [...classes].filter((c) => !out.includes(selector(c)));
    expect(missing, `missing from the stylesheet: ${missing.join(', ')}`).toEqual([]);
  });

  it('contains the accent-line classes the Card header uses, for all six accents', async () => {
    const out = await compile();
    for (const token of [
      '--iai-primary',
      '--iai-accent',
      '--iai-highlight',
      '--iai-success',
      '--iai-danger',
      '--iai-text-subtle',
    ]) {
      expect(out, token).toContain(selector(`bg-[var(${token})]`));
    }
    expect(out).toContain(selector('h-[3px]'));
  });

  it('defines the token variables the components use (light default, dark opt-in)', async () => {
    const out = await compile();
    for (const name of ['--iai-primary', '--iai-primary-text', '--iai-surface']) {
      expect(out, name).toMatch(new RegExp(`${name}:`));
    }
    expect(out).toContain("[data-theme='dark']");
  });

  it("still contains the app's own classes", async () => {
    const out = await compile();
    expect(out).toContain('.min-h-dvh');
  });
}, 60_000);
