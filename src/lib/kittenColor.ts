// Line/marker colour for a kitten. The chosen colour code wins, then a collar
// colour in its name (a kitten called "GRØNN" is drawn green); others get a free palette colour.

/** `hex` is used for text, lines and borders; `swatch` is the true colour shown in pickers. */
export const COLOR_CODES = [
  { value: 'black', label: 'Sort', hex: '#000000' },
  { value: 'green', label: 'Grønn', hex: '#22c55e' },
  { value: 'red', label: 'Rød', hex: '#ef4444' },
  { value: 'pink', label: 'Rosa', hex: '#ec4899' },
  { value: 'blue', label: 'Blå', hex: '#3b82f6' },
  { value: 'orange', label: 'Oransje', hex: '#f97316' },
  // White is drawn light grey so it stays visible on a light background.
  { value: 'white', label: 'Hvit', hex: '#94a3b8', swatch: '#ffffff' },
  { value: 'purple', label: 'Lilla', hex: '#a855f7' },
  { value: 'blank', label: 'Blank', hex: null },
  { value: 'brown', label: 'Brun', hex: '#92400e' },
  { value: 'grey', label: 'Grå', hex: '#4b5563' },
  { value: 'other', label: 'Annet', hex: null },
] as const;

export type ColorCode = (typeof COLOR_CODES)[number]['value'];

export const colorCodeOf = (value?: string | null) => COLOR_CODES.find((c) => c.value === value) ?? null;
export const colorCodeLabel = (value?: string | null) => colorCodeOf(value)?.label ?? null;

const NAMED: [RegExp, string][] = [
  [/r[øo]d|red/, '#ef4444'],
  [/gr[øo]nn|green/, '#22c55e'],
  [/bl[åa]|blue/, '#3b82f6'],
  [/rosa|pink/, '#ec4899'],
  [/brun|brown/, '#92400e'],
  [/lilla|purple/, '#a855f7'],
  [/oransje|orange/, '#f97316'],
  [/gul|yellow/, '#eab308'],
  [/turkis|turquoise/, '#14b8a6'],
  [/svart|sort|black/, '#000000'],
  [/hvit|white|gr[åa]|grey|gray/, '#9ca3af'],
];

const PALETTE = ['#a855f7', '#f97316', '#000000', '#14b8a6', '#eab308', '#9ca3af', '#ef4444', '#22c55e', '#3b82f6', '#ec4899', '#92400e'];

function namedColor(name?: string | null): string | null {
  const n = (name ?? '').toLowerCase();
  if (!n) return null;
  return NAMED.find(([re]) => re.test(n))?.[1] ?? null;
}

export function kittenColors(kittens: { name?: string | null; color_code?: string | null }[]): string[] {
  const fixed = kittens.map((k) => colorCodeOf(k.color_code)?.hex ?? namedColor(k.name));
  const taken = new Set(fixed.filter(Boolean));
  const free = PALETTE.filter((c) => !taken.has(c));
  const pool = free.length ? free : PALETTE;
  let i = 0;
  return fixed.map((c) => c ?? pool[i++ % pool.length]);
}
