export interface StudOffspring {
  id: string;
  name: string;
  registrationNumber?: string;
  emsCode?: string;
  gender?: 'male' | 'female' | '';
  inBreeding: boolean;
  /** Who has the cat in breeding (breeder / owner). */
  home?: string;
  notes?: string;
}

export interface OffspringSummary {
  total: number;
  inBreeding: number;
}

/** Counts offspring across a stud's litters at other catteries and the kittens of own litters. */
export function summarizeOffspring(
  studLitters: { kitten_count?: number | null; offspring: StudOffspring[] }[],
  ownKittens: { in_breeding: boolean }[],
): OffspringSummary {
  const ext = studLitters.reduce(
    (s, l) => ({
      total: s.total + Math.max(l.offspring.length, l.kitten_count ?? 0),
      inBreeding: s.inBreeding + l.offspring.filter((o) => o.inBreeding).length,
    }),
    { total: 0, inBreeding: 0 },
  );
  return {
    total: ext.total + ownKittens.length,
    inBreeding: ext.inBreeding + ownKittens.filter((k) => k.in_breeding).length,
  };
}
