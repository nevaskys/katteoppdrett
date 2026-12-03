// Line/marker colour for a kitten: the collar colour in its name wins
// (a kitten called "GRØNN" is drawn green); others get a free palette colour.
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

export function kittenColors(kittens: { name?: string | null }[]): string[] {
  const named = kittens.map((k) => namedColor(k.name));
  const taken = new Set(named.filter(Boolean));
  const free = PALETTE.filter((c) => !taken.has(c));
  const pool = free.length ? free : PALETTE;
  let i = 0;
  return named.map((c) => c ?? pool[i++ % pool.length]);
}
