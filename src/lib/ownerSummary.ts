// What goes into «Sammendrag til ny eier». Buyer, status and complication details are never
// part of it, and a note is included only when the breeder has ticked that note.
import { hdSummary } from './catHealth';
import { isDeadKitten } from './kittenCounts';
import { kittenColors } from './kittenColor';
import { kittenWeightSeries, WeightPoint } from './kittenWeightSeries';

export interface SummaryOptions {
  parents: boolean;
  weights: boolean;
  care: boolean;
  photo: boolean;
  contact: boolean;
  parentHealth: boolean;
  /** Ids of the notes the breeder ticked; see `selectableNotes`. */
  noteIds: string[];
}

export const DEFAULT_SUMMARY_OPTIONS: SummaryOptions = {
  parents: true, weights: true, care: true, photo: true, contact: true, parentHealth: false, noteIds: [],
};

export interface SummaryKitten {
  id: string;
  name: string | null;
  gender: string | null;
  color: string | null;
  color_code?: string | null;
  ems_code: string | null;
  notes: string | null;
  birth_weight: number | null;
  weight_log: { date: string; weight: number; time?: string }[] | null;
  complication_type?: string | null;
}
export interface SummaryNote { id: string; kitten_id: string; note_date: string; note: string; category: string }
export interface SummaryParent { name: string; breed?: string; color?: string; emsCode?: string; registration?: string; birthDate?: string }
export interface SummaryHealth { cat_id: string; kind: string; record_date: string | null; title: string; result: string | null; hd_left: string | null; hd_right: string | null }
export interface SummaryBreeder { cattery_name?: string | null; contact_email?: string | null; contact_phone?: string | null; website?: string | null }

export interface SummaryInput {
  litter: { name: string; birthDate: string | null };
  /** Every kitten of the litter, in list order. */
  kittens: SummaryKitten[];
  /** One kitten's summary; without it the whole litter is summarised. */
  kittenId?: string;
  mother?: (SummaryParent & { id: string }) | null;
  father?: (SummaryParent & { id: string }) | null;
  externalFatherName?: string | null;
  health?: SummaryHealth[];
  notes: SummaryNote[];
  breeder?: SummaryBreeder | null;
  /** yyyy-MM-dd */
  today: string;
}

export type Fact = [label: string, value: string];
export interface SummaryKittenSection {
  id: string;
  name: string;
  color: string;
  facts: Fact[];
  weights: WeightPoint[] | null;
  care: { date: string; type: string; text: string }[] | null;
  notes: { date: string; text: string }[];
}
export interface SummaryDoc {
  single: boolean;
  subject: string;
  generated: string;
  breeder: string[];
  facts: Fact[];
  parents: { role: string; name: string; facts: Fact[]; health: string[] }[];
  kittens: SummaryKittenSection[];
}

const CARE_TYPES: Record<string, string> = { deworming: 'Ormkur', vaccination: 'Vaksine', care: 'Annen oppfølging' };
const HEALTH_LABEL: Record<string, string> = { dna: 'DNA', hd: 'HD-røntgen', vaccination: 'Vaksine', other: 'Annet' };

export const summaryDate = (iso?: string | null) => (iso && iso.length >= 10 ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');
export const generalNoteId = (kittenId: string) => `general:${kittenId}`;
const genderLabel = (g: string | null) => (g === 'male' ? 'Hann' : g === 'female' ? 'Hunn' : '');
const isCare = (n: SummaryNote) => n.category in CARE_TYPES;

function targets(input: SummaryInput) {
  const named = input.kittens.map((k, i) => ({ kitten: k, name: k.name || `Kattunge ${i + 1}`, color: kittenColors(input.kittens)[i] }));
  return input.kittenId ? named.filter((t) => t.kitten.id === input.kittenId) : named.filter((t) => !isDeadKitten(t.kitten));
}

/** The notes the breeder can tick: free-text notes only, never care records. */
export function selectableNotes(input: SummaryInput) {
  return targets(input).flatMap(({ kitten, name }) => [
    ...(kitten.notes?.trim() ? [{ id: generalNoteId(kitten.id), kittenId: kitten.id, kittenName: name, date: '', text: kitten.notes.trim() }] : []),
    ...input.notes.filter((n) => n.kitten_id === kitten.id && !isCare(n))
      .map((n) => ({ id: n.id, kittenId: kitten.id, kittenName: name, date: summaryDate(n.note_date), text: n.note })),
  ]);
}

function parentFacts(p: SummaryParent): Fact[] {
  return ([
    ['Rase', p.breed], ['Farge', p.color], ['EMS-kode', p.emsCode], ['Reg.nr.', p.registration], ['Født', summaryDate(p.birthDate)],
  ] as [string, string | undefined][]).filter((f): f is Fact => !!f[1]);
}

function healthLines(catId: string, health: SummaryHealth[] = []) {
  return health.filter((h) => h.cat_id === catId && h.kind !== 'vaccination' && h.kind !== 'passport').map((h) => {
    const result = h.kind === 'hd' ? [hdSummary(h.hd_left, h.hd_right), h.result].filter(Boolean).join(' · ') : h.result;
    return [`${HEALTH_LABEL[h.kind] ?? 'Annet'}: ${h.title}`, summaryDate(h.record_date), result].filter(Boolean).join(' – ');
  });
}

export function buildOwnerSummary(input: SummaryInput, options: SummaryOptions): SummaryDoc {
  const list = targets(input);
  const single = !!input.kittenId;
  const picked = new Set(options.noteIds);
  const allNotes = selectableNotes(input);
  const born = summaryDate(input.litter.birthDate);

  const kittens: SummaryKittenSection[] = list.map(({ kitten, name, color }) => {
    const series = kittenWeightSeries(kitten, input.litter.birthDate);
    const latest = series[series.length - 1];
    const facts = ([
      ['Navn', name], ['Kjønn', genderLabel(kitten.gender)], ['Født', born], ['Pelsfarge', kitten.color ?? ''], ['EMS-kode', kitten.ems_code ?? ''],
      ['Fødselsvekt', kitten.birth_weight ? `${kitten.birth_weight} g` : ''],
      ['Siste vekt', latest ? `${latest.weight} g (${summaryDate(latest.date)}${latest.time ? ` kl. ${latest.time}` : ''})` : ''],
    ] as Fact[]).filter((f) => f[1]);
    return {
      id: kitten.id, name, color, facts,
      weights: options.weights && series.length ? series : null,
      care: options.care
        ? input.notes.filter((n) => n.kitten_id === kitten.id && isCare(n))
          .sort((a, b) => a.note_date.localeCompare(b.note_date))
          .map((n) => ({ date: summaryDate(n.note_date), type: CARE_TYPES[n.category], text: n.note === CARE_TYPES[n.category] ? '' : n.note }))
        : null,
      notes: allNotes.filter((n) => n.kittenId === kitten.id && picked.has(n.id)).map((n) => ({ date: n.date, text: n.text })),
    };
  });

  const parents: SummaryDoc['parents'] = [];
  if (options.parents) {
    if (input.mother) parents.push({ role: 'Mor', name: input.mother.name, facts: parentFacts(input.mother), health: options.parentHealth ? healthLines(input.mother.id, input.health) : [] });
    if (input.father) parents.push({ role: 'Far', name: input.father.name, facts: parentFacts(input.father), health: options.parentHealth ? healthLines(input.father.id, input.health) : [] });
    else if (input.externalFatherName?.trim()) parents.push({ role: 'Far', name: input.externalFatherName.trim(), facts: [], health: [] });
  }

  const b = input.breeder;
  return {
    single,
    subject: single ? `${kittens[0]?.name ?? 'Kattunge'} – kull ${input.litter.name}` : `Kull ${input.litter.name}`,
    generated: summaryDate(input.today),
    breeder: options.contact && b ? [b.cattery_name, b.contact_phone, b.contact_email, b.website].filter((v): v is string => !!v?.trim()) : [],
    facts: ([['Kull', input.litter.name], ['Født', born], ...(single ? [] : [['Antall kattunger', String(kittens.length)]])] as Fact[]).filter((f) => f[1]),
    parents,
    kittens,
  };
}

export function summaryFileName(doc: SummaryDoc) {
  const safe = doc.subject.normalize('NFKD').replace(/[^\w\d]+/g, '-').replace(/^-+|-+$/g, '');
  return `Sammendrag-${safe || 'kull'}.pdf`;
}
