import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { COMPONENT_FILES, scanComponentSource } from './helpers/token-scan.js';

const componentDir = new URL('../src/components/', import.meta.url);

describe('the five components use tokens only', () => {
  for (const name of COMPONENT_FILES) {
    it(`${name}.tsx has no hex literal, Tailwind palette class or retired hue token`, () => {
      const source = readFileSync(new URL(`${name}.tsx`, componentDir), 'utf8');
      expect(source.length).toBeGreaterThan(100);
      expect(scanComponentSource(source)).toEqual([]);
    });
  }
});

describe('the scan can fail (failure fixtures)', () => {
  it('finds a hex literal, short and long', () => {
    expect(scanComponentSource("const a = '#e4483f'; const b = '#fff';")).toEqual([
      { kind: 'hex', text: '#e4483f' },
      { kind: 'hex', text: '#fff' },
    ]);
  });

  it('finds from-[#hex] gradient classes through the hex rule', () => {
    expect(scanComponentSource('from-[#159e94] to-[#0c6e67]').length).toBe(2);
  });

  it('finds text-white, bg-white and bg-black', () => {
    const kinds = scanComponentSource('text-white bg-white bg-black').map((f) => f.text);
    expect(kinds).toEqual(['text-white', 'bg-white', 'bg-black']);
  });

  it('finds every named palette family followed by a number', () => {
    const families = [
      'emerald',
      'green',
      'red',
      'amber',
      'cyan',
      'sky',
      'blue',
      'orange',
      'violet',
      'teal',
      'indigo',
      'slate',
      'gray',
      'zinc',
      'neutral',
      'stone',
    ];
    for (const f of families) {
      expect(scanComponentSource(`bg-${f}-500`), f).toEqual([
        { kind: 'palette-class', text: `${f}-500` },
      ]);
    }
  });

  it('finds every retired hue token and its deep partner', () => {
    for (const hue of [
      'red',
      'blue',
      'green',
      'amber',
      'orange',
      'violet',
      'teal',
      'indigo',
    ]) {
      expect(scanComponentSource(`var(--iai-${hue})`)).toHaveLength(1);
      expect(scanComponentSource(`var(--iai-${hue}-deep)`)).toHaveLength(1);
    }
  });

  it('does not flag the semantic tokens the components should use', () => {
    const clean =
      'bg-[var(--iai-primary)] text-[var(--iai-primary-text)] hover:bg-[var(--iai-primary-deep)] border-[var(--iai-input-border)] text-[var(--iai-text-subtle)] bg-[var(--iai-danger)]';
    expect(scanComponentSource(clean)).toEqual([]);
  });
});
