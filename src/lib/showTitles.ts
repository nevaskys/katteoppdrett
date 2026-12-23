// Sertifikater og vei til neste tittel etter FIFes utstillingsreglement med NRRs tillegg
// (UR 2026 nr. 2, kap. 4): §§ 4.2–4.6, 4.14–4.16 og 4.18.

export type Award =
  | 'CACC' | 'CACJ' | 'CAC' | 'CAP' | 'CACIB' | 'CAPIB'
  | 'CAGCIB' | 'CAGPIB' | 'CACS' | 'CAPS' | 'BIV' | 'BIS' | 'BOS';

export interface ShowEntry {
  date: string;
  result?: string | null;
  /** Klassen slik den står på resultatet, f.eks. «9 (Åpen)». */
  className?: string | null;
  judge?: string | null;
  show?: string | null;
  location?: string | null;
  ems?: string | null;
}

export interface CatInfo {
  name?: string | null;
  birthDate?: string | null;
}

const AWARD_RE = /\b(CAGCIB|CAGPIB|CACIB|CAPIB|CACS|CAPS|CACC|CACJ|CAC|CAP|BIV|BIS|BOS)\b/g;

/** Sertifikater og plasseringer i en resultattekst. «Nominert BIS» er ikke en BIS. */
export function parseAwards(result?: string | null): Set<Award> {
  const text = (result ?? '').toUpperCase().replace(/NOMINERT(\s+TIL)?\s+(BIS|BOS)/g, 'NOM');
  return new Set((text.match(AWARD_RE) ?? []) as Award[]);
}

const CLASS_OF_CERT: Partial<Record<Award, number>> = {
  CACC: 12, CACJ: 11, CAP: 10, CAC: 9, CAPIB: 8, CACIB: 7, CAGPIB: 6, CAGCIB: 5, CAPS: 4, CACS: 3,
};

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);

function addYears(date: string, years: number, days: number): string {
  const d = new Date(utc(date));
  const year = d.getUTCFullYear() + years;
  const month = d.getUTCMonth();
  // 29. februar får 28. februar som årsdag i et år uten skuddag.
  const day = Math.min(d.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  d.setUTCFullYear(year, month, day);
  return new Date(d.getTime() + days * DAY).toISOString().slice(0, 10);
}

/** Exact calendar-month birthday, including months with fewer days. */
function addMonths(date: string, months: number): string {
  const d = new Date(utc(date));
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return first.toISOString().slice(0, 10);
}

/** Klassenummer: fra resultatet, ellers fra sertifikatet, ellers fra alderen for kattunge og ungdyr. */
export function classNumber(entry: ShowEntry, awards: Set<Award>, birthDate?: string | null): number | null {
  const m = (entry.className ?? '').match(/^\s*(\d{1,2})/);
  if (m) return Number(m[1]);
  for (const a of awards) if (CLASS_OF_CERT[a]) return CLASS_OF_CERT[a]!;
  if (birthDate && entry.date) {
    if (entry.date < birthDate.slice(0, 10)) return null;
    if (entry.date >= addMonths(birthDate, 4) && entry.date < addMonths(birthDate, 8)) return 12;
    if (entry.date >= addMonths(birthDate, 8) && entry.date < addMonths(birthDate, 12)) return 11;
  }
  return null;
}

const COUNTRIES: [RegExp, string][] = [
  [/\b(sweden|sverige)\b/i, 'Sverige'],
  [/\b(denmark|danmark)\b/i, 'Danmark'],
  [/\b(finland|suomi)\b/i, 'Finland'],
  [/\b(poland|polen|polska)\b/i, 'Polen'],
  [/\b(germany|tyskland|deutschland)\b/i, 'Tyskland'],
  [/\b(netherlands|nederland|holland)\b/i, 'Nederland'],
  [/\b(belgium|belgia)\b/i, 'Belgia'],
  [/\b(estonia|estland)\b/i, 'Estland'],
  [/\b(latvia)\b/i, 'Latvia'],
  [/\b(lithuania|litauen)\b/i, 'Litauen'],
  [/\b(iceland|island)\b/i, 'Island'],
  [/\b(czech republic|czechia|tsjekkia)\b/i, 'Tsjekkia'],
  [/\b(austria|østerrike)\b/i, 'Østerrike'],
  [/\b(switzerland|sveits)\b/i, 'Sveits'],
  [/\b(france|frankrike)\b/i, 'Frankrike'],
  [/\b(italy|italia)\b/i, 'Italia'],
  [/\b(spain|spania)\b/i, 'Spania'],
  [/\b(portugal)\b/i, 'Portugal'],
  [/\b(hungary|ungarn)\b/i, 'Ungarn'],
  [/\b(slovakia)\b/i, 'Slovakia'],
  [/\b(slovenia)\b/i, 'Slovenia'],
  [/\b(croatia|kroatia)\b/i, 'Kroatia'],
  [/\b(norway|norge)\b/i, 'Norge'],
];

/** Landet leses fra utstillingens navn eller sted; uten land i navnet regnes utstillingen som norsk. */
export function showCountry(show?: string | null, location?: string | null): string {
  const text = `${show ?? ''} ${location ?? ''}`;
  for (const [re, name] of COUNTRIES) if (re.test(text)) return name;
  return 'Norge';
}

export interface Alternative {
  /** Antall sertifikater som kreves. */
  need: number;
  judges: number;
  countries: number;
  /** Hvor mange sertifikater som minst mangler når antall, dommere og land regnes med. */
  remaining: number;
}

export interface TitleStep {
  title: string;
  cert: Award;
  count: number;
  judges: number;
  countries: string[];
  alternatives: Alternative[];
  /** Kravene er oppfylt av de registrerte sertifikatene. */
  met: boolean;
  /** Tittelen er oppnådd: kravene er oppfylt, eller navnet, klassen eller et høyere sertifikat viser det. */
  done: boolean;
  /** EMS-koder sertifikatene er registrert med, når det er flere enn én (§ 4.6). */
  emsCodes: string[];
  /** Juvenile certificates must be won before this birthday. */
  ageDeadline?: string;
}

export interface MeritProgress {
  title: string;
  label: string;
  count: number;
  need: number;
  remaining: number;
  done: boolean;
  /** Tidligste dato den siste kan telle, når kvalifiseringsperioden ikke er ute. */
  earliest?: string;
  /** Tittelen står i kattens navn. */
  awarded?: boolean;
  /** Kalenderperiode mellom første og siste tellende resultat, ikke bare tid som har gått i dag. */
  period?: { years: number; first: string; last: string; qualifyingDate: string; met: boolean };
}

export interface TitleSummary {
  counts: Partial<Record<Award, number>>;
  ladder: 'adult' | 'neuter';
  steps: TitleStep[];
  current: string | null;
  next: TitleStep | null;
  juvenile: TitleStep[];
  merits: MeritProgress[];
  /** BIS/BOS der klassen ikke er kjent, og som derfor ikke er regnet med. */
  unknownClassBis: number;
}

interface StepRule { title: string; cert: Award; options: { need: number; judges: number; countries: number }[] }

const ADULT: StepRule[] = [
  { title: 'CH', cert: 'CAC', options: [{ need: 3, judges: 3, countries: 1 }] },
  { title: 'IC', cert: 'CACIB', options: [{ need: 4, judges: 3, countries: 1 }] },
  { title: 'GIC', cert: 'CAGCIB', options: [{ need: 6, judges: 3, countries: 2 }, { need: 9, judges: 3, countries: 1 }] },
  { title: 'SC', cert: 'CACS', options: [{ need: 9, judges: 5, countries: 2 }, { need: 12, judges: 5, countries: 1 }] },
];
const NEUTER: StepRule[] = [
  { title: 'PR', cert: 'CAP', options: ADULT[0].options },
  { title: 'IP', cert: 'CAPIB', options: ADULT[1].options },
  { title: 'GIP', cert: 'CAGPIB', options: ADULT[2].options },
  { title: 'SP', cert: 'CAPS', options: ADULT[3].options },
];
const JUVENILE: StepRule[] = [
  { title: 'KCH', cert: 'CACC', options: ADULT[0].options },
  { title: 'JCH', cert: 'CACJ', options: ADULT[0].options },
];

const norm = (s?: string | null) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

interface Parsed { entry: ShowEntry; awards: Set<Award>; cls: number | null }

function buildStep(rule: StepRule, rows: Parsed[]): TitleStep {
  const certs = rows.filter((r) => r.awards.has(rule.cert));
  const judges = new Set(certs.map((r) => norm(r.entry.judge)).filter(Boolean)).size;
  const countries = [...new Set(certs.map((r) => showCountry(r.entry.show, r.entry.location)))];
  const ems = [...new Set(certs.map((r) => norm(r.entry.ems).toUpperCase()).filter(Boolean))];
  const alternatives = rule.options.map((o) => ({
    ...o,
    remaining: Math.max(o.need - certs.length, o.judges - judges, o.countries - countries.length, 0),
  }));
  const met = alternatives.some((a) => a.remaining === 0);
  return {
    title: rule.title, cert: rule.cert, count: certs.length, judges, countries, alternatives,
    met, done: met, emsCodes: ems.length > 1 ? ems : [],
  };
}

function merit(
  title: string, label: string, dates: string[], need: number,
  span?: { years: number }, today = '',
): MeritProgress {
  const sorted = [...dates].sort();
  const count = sorted.length;
  let remaining = Math.max(need - count, 0);
  let earliest: string | undefined;
  let period: MeritProgress['period'];
  if (span && count > 0) {
    earliest = addYears(sorted[0], span.years, 1);
    period = { years: span.years, first: sorted[0], last: sorted[count - 1], qualifyingDate: earliest, met: sorted[count - 1] >= earliest };
    if (count >= need && !period.met) remaining = 1;
    if (remaining === 0 || earliest <= today) earliest = undefined;
  }
  return { title, label, count, need, remaining, done: remaining === 0, earliest, period };
}

export function titleSummary(entries: ShowEntry[], cat: CatInfo = {}, today = new Date().toISOString().slice(0, 10)): TitleSummary {
  const rows: Parsed[] = entries
    .map((entry) => {
      const awards = parseAwards(entry.result);
      return { entry, awards, cls: classNumber(entry, awards, cat.birthDate) };
    })
    .sort((a, b) => a.entry.date.localeCompare(b.entry.date));

  const counts: Partial<Record<Award, number>> = {};
  for (const r of rows) for (const a of r.awards) counts[a] = (counts[a] ?? 0) + 1;

  // Stigen følger den siste bedømmelsen i en voksen- eller kastratklasse (1–10).
  const lastClassed = [...rows].reverse().find((r) => r.cls !== null && r.cls >= 1 && r.cls <= 10);
  const ladder: 'adult' | 'neuter' = lastClassed && lastClassed.cls! % 2 === 0 ? 'neuter' : 'adult';
  const rules = ladder === 'neuter' ? NEUTER : ADULT;
  const steps = rules.map((rule) => buildStep(rule, rows));

  // Bevis for oppnådd tittel: tittel foran navnet, klassen katten har stilt i, eller sertifikat på et høyere trinn.
  let reached = -1;
  const TITLE = /^P?(SC|SP|GIC|GIP|IC|IP|CH|PR|KCH|JCH)$|^(JW|DSM|DVM|DSW|NW|IW|SW|WW|NSW)$/;
  const prefix: string[] = [];
  for (const word of (cat.name ?? '').trim().toUpperCase().split(/[\s,]+/)) {
    if (!TITLE.test(word)) break;
    prefix.push(word.replace(/^P(?=(CH|PR|IC|IP)$)/, ''));
  }
  rules.forEach((rule, i) => { if (prefix.includes(rule.title)) reached = Math.max(reached, i); });
  const parity = ladder === 'neuter' ? 0 : 1;
  for (const r of rows) {
    if (r.cls === null || r.cls < 1 || r.cls > 10 || r.cls % 2 !== parity) continue;
    // Klasse 9/10 = ingen tittel, 7/8 = CH/PR, 5/6 = IC/IP, 3/4 = GIC/GIP, 1/2 = SC/SP.
    reached = Math.max(reached, 3 - Math.floor((r.cls - 1) / 2));
  }
  steps.forEach((s, i) => { if (s.count > 0) reached = Math.max(reached, i - 1); });
  steps.forEach((s, i) => { if (i <= reached) s.done = true; });
  // Et trinn teller som oppnådd av sertifikatene bare når alle lavere trinn er oppnådd.
  let open = false;
  for (const s of steps) { if (open) s.done = false; if (!s.done) open = true; }

  const doneSteps = steps.filter((s) => s.done);
  let current = doneSteps.length ? doneSteps[doneSteps.length - 1].title : null;
  let next = steps.find((s) => !s.done) ?? null;

  const juvenileSteps = JUVENILE.map((rule, i) => {
    const start = cat.birthDate ? addMonths(cat.birthDate, i === 0 ? 4 : 8) : undefined;
    const ageDeadline = cat.birthDate ? addMonths(cat.birthDate, i === 0 ? 8 : 12) : undefined;
    const step = buildStep(rule, rows.filter(r => !start || r.entry.date >= start && r.entry.date < ageDeadline!));
    return { ...step, done: step.met || prefix.includes(rule.title), ageDeadline };
  });
  const activeJuvenile = cat.birthDate
    ? today >= addMonths(cat.birthDate, 4) && today < addMonths(cat.birthDate, 8) ? juvenileSteps[0]
      : today >= addMonths(cat.birthDate, 8) && today < addMonths(cat.birthDate, 12) ? juvenileSteps[1] : undefined
    : !lastClassed && rows.length ? juvenileSteps.find(s => CLASS_OF_CERT[s.cert] === rows[rows.length - 1].cls) : undefined;
  if (!current) current = [...juvenileSteps].reverse().find(s => s.done)?.title ?? null;
  if (activeJuvenile) next = activeJuvenile.done ? null : activeJuvenile;
  const juvenile = juvenileSteps.filter(s => s.count > 0 || s.done || s === activeJuvenile).reverse();

  const bivDates = rows.filter((r) => r.awards.has('BIV') && (r.cls === null || r.cls <= 12)).map((r) => r.entry.date);
  const isBis = (r: Parsed) => r.awards.has('BIS') || r.awards.has('BOS');
  const adultBis = rows.filter((r) => isBis(r) && r.cls !== null && (r.cls <= 10 || r.cls === 14));
  const juniorBis = rows.filter((r) => r.awards.has('BIS') && (r.cls === 11 || r.cls === 12));
  const unknownClassBis = rows.filter((r) => isBis(r) && r.cls === null).length;

  const merits: MeritProgress[] = [];
  if (bivDates.length) merits.push(merit('DVM', 'BIV', bivDates, 10, { years: 2 }, today));
  if (adultBis.length) merits.push(merit('DSM', 'BIS/BOS som voksen', adultBis.map((r) => r.entry.date), 10, { years: 2 }, today));
  if (juniorBis.length) merits.push(merit('JW', 'BIS som kattunge/ungdyr', juniorBis.map((r) => r.entry.date), 5));
  if (cat.birthDate) {
    const seven = addYears(cat.birthDate, 7, 0);
    const senior = adultBis.filter((r) => r.entry.date >= seven).map((r) => r.entry.date);
    if (senior.length || today >= seven && adultBis.length) {
      merits.push(merit('DSW', 'BIS/BOS etter fylte 7 år', senior, 5, { years: 1 }, today));
    }
  }

  // Titler som står i kattens navn (f.eks. «… JW DVM») er allerede godkjent.
  const nameWords = new Set((cat.name ?? '').toUpperCase().split(/[\s,]+/));
  for (const m of merits) {
    if (nameWords.has(m.title)) Object.assign(m, { done: true, remaining: 0, earliest: undefined, awarded: true });
  }

  return { counts, ladder, steps, current, next, juvenile, merits, unknownClassBis };
}

/** «Mangler 7 (i minst 2 land) eller 10 (i ett land)». */
export function remainingText(step: TitleStep): string {
  const parts = step.alternatives.map((a) =>
    step.alternatives.length > 1
      ? `${a.remaining} (${a.need} utstillinger ${a.countries > 1 ? `i minst ${a.countries} land` : 'i ett land'})`
      : `${a.remaining}`,
  );
  return `Mangler ${parts.join(' eller ')} ${step.cert}`;
}
