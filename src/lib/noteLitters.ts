/**
 * Which litter each row of a read note belongs to.
 * The app never guesses: a row goes to another litter only when the note itself names it.
 * - Nothing in the note names a litter: everything belongs to the litter the note was opened from.
 * - Some rows name a litter and others do not: the unnamed rows get no litter (null),
 *   and the breeder must choose before saving.
 */
export function assignRowLitters(
  named: (string | null | undefined)[],
  /** Litter the note was opened from; null when opened from the litter overview */
  currentLitterId: string | null,
  knownLitterIds: Iterable<string>,
): (string | null)[] {
  const known = new Set(knownLitterIds);
  if (currentLitterId) known.add(currentLitterId);
  const cleaned = named.map((id) => (id && known.has(id) ? id : null));
  const anyNamed = cleaned.some(Boolean);
  return cleaned.map((id) => id ?? (anyNamed ? null : currentLitterId));
}
