import { countsAsBorn } from './reproduction';
import { isDeadKitten } from './kittenCounts';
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

export interface BornLitterSummary {
  litters: number;
  kittens: number;
}

/** Counts every born litter, including litters sired at other catteries. */
export function summarizeBornLitters(
  ownLitters: { id: string; birth_date: string | null; kitten_count: number | null; reproduction?: unknown }[],
  ownKittens: { litter_id: string; complication_type?: string | null }[],
  studLitters: { birth_date: string | null; kitten_count: number | null; offspring: unknown[] }[],
): BornLitterSummary {
  const bornOwn = ownLitters.filter((l) => countsAsBorn(l.reproduction, l.birth_date, l.kitten_count, ownKittens.filter(k => k.litter_id === l.id).length));
  const bornStud = studLitters.filter((l) => l.birth_date);
  const ownKittenCount = bornOwn.reduce((sum, litter) => {
    const listed = ownKittens.filter((kitten) => kitten.litter_id === litter.id);
    return sum + Math.max(0, (listed.length || litter.kitten_count || 0) - listed.filter(isDeadKitten).length);
  }, 0);
  const studKittenCount = bornStud.reduce(
    (sum, litter) => sum + Math.max(litter.offspring.length, litter.kitten_count ?? 0),
    0,
  );
  return { litters: bornOwn.length + bornStud.length, kittens: ownKittenCount + studKittenCount };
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
