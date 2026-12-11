/**
 * The vendored Ops brand tokens. The three files next to this one are byte copies from
 * the Operations Platform repository, written by `pnpm brand:sync`; do not edit them.
 */
import brandJson from './brand.tokens.json';
import { parseBrand, type BrandTokens } from './recipe';

export { brandVersion, parseBrand } from './recipe';
export type { BrandTokens } from './recipe';

/** The vendored brand tokens, validated. */
export function readBrand(): BrandTokens {
  return parseBrand(brandJson);
}
