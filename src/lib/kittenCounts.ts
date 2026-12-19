/** Includes the historical death value, but never a complications-only tag. */
export const DEAD_KITTEN_TYPES = ['stillborn', 'deceased', 'died'];
export const isDeadKitten = (kitten: { complication_type?: string | null }) =>
  DEAD_KITTEN_TYPES.includes(kitten.complication_type ?? '');

export function kittenCounts(total: number, dead: number) {
  return { living: Math.max(0, total - dead), dead };
}

export function kittenCountLabel(total: number, dead: number, noun = '') {
  const count = kittenCounts(total, dead);
  return `${count.living}${noun ? ` ${noun}` : ''}${count.dead ? ` (${count.dead} døde)` : ''}`;
}
