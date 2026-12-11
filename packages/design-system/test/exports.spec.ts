import { describe, it, expect } from 'vitest';
import * as DS from '../src/index.js';

describe('design-system barrel export', () => {
  it('exports token constants', () => {
    expect(DS.COLORS).toBeDefined();
    expect(DS.BRAND_COLORS).toBeDefined();
    expect(DS.LEGACY_HUES).toBeDefined();
    expect(DS.FONTS).toBeDefined();
    expect(DS.SPACE).toBeDefined();
    expect(DS.RADIUS).toBeDefined();
    expect(DS.MOTION).toBeDefined();
    expect(DS.STATUS_COLORS).toBeDefined();
    expect(DS.STATUS_COLORS_DARK).toBeDefined();
  });

  it('no longer exports the retired spectrum and card gradient', () => {
    const exported: Record<string, unknown> = { ...DS };
    expect(exported['SPECTRUM']).toBeUndefined();
    expect(exported['CARD_GRADIENT']).toBeUndefined();
  });

  it('exports React components as functions', () => {
    expect(DS.InfinityMark).toBeTypeOf('function');
    expect(DS.Button).toBeTypeOf('function');
    expect(DS.Card).toBeTypeOf('function');
    expect(DS.ModularCard).toBeTypeOf('function');
    expect(DS.Badge).toBeTypeOf('function');
    expect(DS.StatusPill).toBeTypeOf('function');
  });

  it('package name constant is correct', () => {
    expect(DS.PACKAGE_NAME).toBe('@infinite-ai/design-system');
  });
});
