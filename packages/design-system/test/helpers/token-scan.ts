/**
 * The scan the five migrated components must pass: no hex literal, no Tailwind default-palette
 * class, no retired hue token. Pure text functions, so the failure fixtures call the same code
 * as the real files.
 */
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const PALETTE_FIXED = /\b(?:text-white|bg-white|bg-black)\b/g;
const PALETTE_SCALE =
  /\b(?:emerald|green|red|amber|cyan|sky|blue|orange|violet|teal|indigo|slate|gray|zinc|neutral|stone)-\d{2,3}\b/g;
const RETIRED_HUE_TOKEN =
  /--iai-(?:red|blue|green|amber|orange|violet|teal|indigo)(?:-deep)?\b/g;

export interface ScanFinding {
  readonly kind: 'hex' | 'palette-class' | 'retired-hue-token';
  readonly text: string;
}

/** Every violation in `source`, in the order the kinds are listed. Empty means clean. */
export function scanComponentSource(source: string): ScanFinding[] {
  const out: ScanFinding[] = [];
  const add = (kind: ScanFinding['kind'], re: RegExp): void => {
    for (const m of source.matchAll(re)) out.push({ kind, text: m[0] });
  };
  add('hex', HEX);
  add('palette-class', PALETTE_FIXED);
  add('palette-class', PALETTE_SCALE);
  add('retired-hue-token', RETIRED_HUE_TOKEN);
  return out;
}

export const COMPONENT_FILES = [
  'Button',
  'Card',
  'Badge',
  'StatusPill',
  'InfinityMark',
] as const;
