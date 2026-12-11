#!/usr/bin/env tsx
/**
 * Vendor the Ops brand tokens: `pnpm brand:sync <path to an Operations Platform checkout>`.
 *
 * Copies brand/brand.tokens.json, brand.tokens.css and fonts.manifest.json byte for byte
 * into packages/design-system/src/brand/, then generates theme.generated.css from the JSON.
 * Refuses, writing nothing, when the source `version` does not recompute with the recipe in
 * the Ops docs/BRAND_TOKENS.md or when the css and fonts disagree with the json.
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  parseBrand,
  parseFontsManifest,
  generateThemeCss,
  checkVersion,
  checkCssHeaderVersion,
  checkCssMatchesJson,
  checkFontsMatch,
} from '../packages/design-system/src/brand/recipe.js';

const FILES = ['brand.tokens.json', 'brand.tokens.css', 'fonts.manifest.json'] as const;
const target = resolve(import.meta.dirname, '../packages/design-system/src/brand');

const opsPath = process.argv[2];
if (opsPath === undefined) {
  console.error('usage: pnpm brand:sync <path to an Operations Platform checkout>');
  process.exit(2);
}
const source = resolve(opsPath, 'brand');

try {
  const brand = parseBrand(
    JSON.parse(readFileSync(resolve(source, 'brand.tokens.json'), 'utf8')),
  );
  const css = readFileSync(resolve(source, 'brand.tokens.css'), 'utf8');
  const manifest = parseFontsManifest(
    JSON.parse(readFileSync(resolve(source, 'fonts.manifest.json'), 'utf8')),
  );
  const problems = [
    ...checkVersion(brand),
    ...checkCssHeaderVersion(brand, css),
    ...checkCssMatchesJson(brand, css),
    ...checkFontsMatch(brand, manifest),
  ];
  if (problems.length > 0) {
    console.error(`brand:sync refused; nothing was written. ${source} is inconsistent:`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  for (const f of FILES) copyFileSync(resolve(source, f), resolve(target, f));
  writeFileSync(resolve(target, 'theme.generated.css'), generateThemeCss(brand));
  console.log(
    `brand:sync ok. version ${brand.version}; wrote ${FILES.join(', ')} and theme.generated.css`,
  );
} catch (err) {
  console.error(
    `brand:sync refused; nothing was written: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
}
