import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { DEFAULT_WEIGHT_SETTINGS, DEFAULT_GAIN_RULES, gainBelowRule, classifyDailyWeight, WEIGHT_STATUS_LABEL, type WeightSettings, type WeightStatus } from './weightSettings';
import { isDeadKitten } from './kittenCounts';
import { weightReadings, type LoggedWeight } from './weightNote';

// Every registered weighing is analysed here: change since the previous one, and
// development over a day. The limits are the ones the app already used, kept until
// they have been reviewed professionally.
/** A day's gain is too low below this percentage … */
export const LOW_GAIN_PERCENT = 5;
/** … or below this many grams. */
export const LOW_GAIN_GRAMS = 8;
/** A weighing from the day before counts as «about 24 hours ago» within these hours. */
export const DAY_WINDOW_HOURS = { min: 18, max: 30 };

export interface Weighing {
  date: string;
  /** Only when a clock time was actually registered */
  time?: string;
  weight: number;
  birth?: boolean;
}

export interface WeighingComparison {
  ref: Weighing;
  grams: number;
  percent: number;
  /** Actual minutes between the weighings; null when a clock time is missing */
  minutes: number | null;
}

/** '24h' is timed on both sides; 'day' only compares one date with the date before. */
export type DailyComparison = WeighingComparison & { basis: '24h' | 'day' };

export interface WeightAlert {
  kind: 'drop' | 'daily' | 'weekly' | 'birth-loss' | 'birth-weight' | 'trend' | 'doubling' | 'siblings' | 'overdue';
  level: 'red' | 'yellow' | 'orange';
  title: string;
  message: string;
  weighing: Weighing;
  comparison?: WeighingComparison;
}

export interface AnalysedWeighing extends Weighing {
  sincePrevious: WeighingComparison | null;
  daily: DailyComparison | null;
  weekly: WeighingComparison | null;
  dropAlert: WeightAlert | null;
  dailyAlert: WeightAlert | null;
  status: WeightStatus | null;
}

export interface WeighedKitten {
  birth_weight: number | null;
  weight_log: LoggedWeight[] | null;
  complication_type?: string | null;
}

/** All weighings in the order they were made, the birth weight included. */
export function kittenWeighings(kitten: WeighedKitten, birthDate?: string | null, birthTime?: string | null): Weighing[] {
  const list: Weighing[] = [...(kitten.weight_log ?? [])]
    .filter((entry) => entry?.date)
    .sort((a, b) => a.date.slice(0, 10).localeCompare(b.date.slice(0, 10)))
    .flatMap((entry) => weightReadings(entry).map((r) => ({ date: entry.date.slice(0, 10), ...r })))
    .filter((w) => typeof w.weight === 'number' && w.weight > 0);
  if (birthDate && kitten.birth_weight) {
    const actual = birthTime && Number.isFinite(parseISO(birthTime).getTime()) ? parseISO(birthTime) : null;
    const date = actual ? format(actual, 'yyyy-MM-dd') : birthDate.slice(0, 10);
    const time = actual ? format(actual, 'HH:mm') : undefined;
    const at = list.findIndex((w) => w.date >= date);
    // The same value noted first on the birth date is the birth weighing itself.
    if (at >= 0 && list[at].date === date && list[at].weight === kitten.birth_weight && (!time || list[at].time === time)) list[at] = { ...list[at], birth: true };
    else list.splice(at < 0 ? list.length : at, 0, { date, ...(time ? { time } : {}), weight: kitten.birth_weight, birth: true });
  }
  return list;
}

function minutesBetween(from: Weighing, to: Weighing): number | null {
  if (!from.time || !to.time) return null;
  const minutes = Math.round((parseISO(`${to.date}T${to.time}`).getTime() - parseISO(`${from.date}T${from.time}`).getTime()) / 60000);
  return minutes >= 0 ? minutes : null;
}

const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseISO(to), parseISO(from));

function compare(ref: Weighing, current: Weighing): WeighingComparison {
  const grams = current.weight - ref.weight;
  return { ref, grams, percent: (grams / ref.weight) * 100, minutes: minutesBetween(ref, current) };
}

/** Uses real readings 6–8 days apart, nearest to seven days. Never interpolates a weight. */
export function weeklyComparison(current: Weighing, all: Weighing[]): WeighingComparison | null {
  const candidates=all.filter(w=>{const days=daysBetween(w.date,current.date);return days>=6&&days<=8;});
  if(!candidates.length)return null;
  const timed=candidates.filter(w=>w.time&&current.time).map(ref=>({ref,minutes:minutesBetween(ref,current)!}))
    .filter(c=>c.minutes>=6*1440&&c.minutes<=8*1440).sort((a,b)=>Math.abs(a.minutes-7*1440)-Math.abs(b.minutes-7*1440));
  const ref=timed[0]?.ref??[...candidates].reverse().sort((a,b)=>Math.abs(daysBetween(a.date,current.date)-7)-Math.abs(daysBetween(b.date,current.date)-7))[0];
  return compare(ref,current);
}

function dailyComparison(current: Weighing, all: Weighing[], lastOfDay: boolean): DailyComparison | null {
  const dayBefore = all.filter((w) => daysBetween(w.date, current.date) === 1);
  if (!dayBefore.length) return null;
  const timed = dayBefore
    .map((ref) => ({ ref, minutes: minutesBetween(ref, current) }))
    .filter((c): c is { ref: Weighing; minutes: number } => c.minutes !== null);
  const distance = (minutes: number) => Math.abs(minutes - 24 * 60);
  const closest = timed
    .filter((c) => c.minutes >= DAY_WINDOW_HOURS.min * 60 && c.minutes <= DAY_WINDOW_HOURS.max * 60)
    .sort((a, b) => distance(a.minutes) - distance(b.minutes))[0];
  if (closest) return { basis: '24h', ...compare(closest.ref, current) };

  // Without a usable clock time, only the day's last weighing is compared date by date.
  if (!lastOfDay) return null;
  if (!current.time) return { basis: 'day', ...compare(dayBefore[dayBefore.length - 1], current) };
  // Longer than the window still shows too little growth; shorter is too soon to judge.
  const longer = timed.filter((c) => c.minutes > DAY_WINDOW_HOURS.max * 60).sort((a, b) => a.minutes - b.minutes)[0];
  const ref = longer?.ref ?? dayBefore.filter((w) => !w.time).at(-1);
  return ref ? { basis: 'day', ...compare(ref, current) } : null;
}

function dailyAlert(weighing: Weighing, daily: DailyComparison, age: number | null, settings: WeightSettings): WeightAlert | null {
  const { grams, percent, basis } = daily;
  const status = classifyDailyWeight(grams, percent, age, settings);
  if (status === 'green') return null;
  if (status && age !== null && age >= 0 && age < 28) {
    const title = `${WEIGHT_STATUS_LABEL[status]} · ${basis === '24h' ? 'Over ca. et døgn' : 'Fra dagen før'}`;
    const message = status === 'critical' ? `Vekttap på ${settings.criticalLossPercent} % eller mer – kontakt veterinær umiddelbart.` : status === 'red' ? 'Uendret vekt eller vektnedgang – kontakt veterinær for vurdering.' : 'Lavere enn den valgte veiledende døgnøkningen. Kontroller dieatferd og følg utviklingen tett.';
    return {kind:'daily', title, message, level:status==='critical'||status==='red'?'red':status, weighing, comparison:daily};
  }
  // After four weeks, a positive daily gain is not judged against neonatal limits.
  // Weekly development is evaluated separately; drops and zero gain stay independent.
  if (age !== null && age >= 28 && grams > 0) return null;
  if (grams > 0 && percent >= LOW_GAIN_PERCENT && grams >= LOW_GAIN_GRAMS) return null;
  const title = basis === '24h' ? 'For lite økning over ca. et døgn' : 'For lite økning fra dagen før';
  const base = { kind: 'daily' as const, title, weighing, comparison: daily };
  if (grams < 0) return { ...base, level: 'red', message: `Lavere enn ${basis === '24h' ? 'for ca. et døgn siden' : 'dagen før'} – kontakt veterinær.` };
  if (grams === 0) return { ...base, level: 'red', message: 'Ingen vektøkning – faresignal, kontakt veterinær.' };
  return { ...base, level: 'yellow', message: `Lav vektøkning (under ${LOW_GAIN_PERCENT} % eller ${LOW_GAIN_GRAMS} g) – ekstra oppfølging.` };
}

export function weighingAgeDays(w: Weighing, birthDate?: string | null, birthTime?: string | null): number | null {
  if (birthTime && w.time) {
    const elapsed = (parseISO(`${w.date}T${w.time}`).getTime() - parseISO(birthTime).getTime()) / 86400000;
    if (Number.isFinite(elapsed)) return elapsed;
  }
  if (!birthDate) return null;
  return daysBetween(birthTime && Number.isFinite(parseISO(birthTime).getTime()) ? format(parseISO(birthTime),'yyyy-MM-dd') : birthDate.slice(0,10), w.date);
}

export function analyseKittenWeighings(kitten: WeighedKitten, birthDate?: string | null, settings = DEFAULT_WEIGHT_SETTINGS, birthTime?: string | null): AnalysedWeighing[] {
  const all = kittenWeighings(kitten, birthDate, birthTime);
  return all.map((weighing, i) => {
    const sincePrevious = i > 0 ? compare(all[i - 1], weighing) : null;
    const daily = dailyComparison(weighing, all, all[i + 1]?.date !== weighing.date);
    const age = weighingAgeDays(weighing, birthDate, birthTime);
    const weekly=age!==null&&age>=28?weeklyComparison(weighing,all):null;
    const firstDay = !!birthTime && !!weighing.time && age !== null && age >= 0 && age < 1;
    const criticalDrop = sincePrevious && sincePrevious.percent <= -settings.criticalLossPercent;
    const dropAlert: WeightAlert | null = sincePrevious && sincePrevious.grams < 0 ? {
      kind: 'drop', level: firstDay && !criticalDrop ? 'yellow' : 'red', title: criticalDrop ? '🚨 Kritisk vekttap siden forrige veiing' : 'Nedgang siden forrige veiing',
      message: criticalDrop ? 'Kontakt veterinær umiddelbart.' : firstDay ? 'Vekttap første levedøgn – kontroller dieatferd og følg opp nå. Ikke vent til det har gått 24 timer.' : 'Vektnedgang – kontakt veterinær for vurdering.', weighing, comparison: sincePrevious,
    } : null;
    return { ...weighing, sincePrevious, daily, weekly, dropAlert, status: kitten.birth_weight && (weighing.weight-kitten.birth_weight)/kitten.birth_weight <= -settings.criticalLossPercent/100 ? 'critical' : dropAlert ? criticalDrop ? 'critical' : firstDay ? 'yellow' : 'red' : daily ? classifyDailyWeight(daily.grams,daily.percent,age,settings) : null, dailyAlert: daily ? dailyAlert(weighing, daily, age, settings) : null };
  });
}

/** A kitten's current warnings, each at most once. Empty for old or dead kittens' weighings. */
export function activeWeightAlerts(kitten: WeighedKitten, birthDate: string | null | undefined, today = new Date(), settings = DEFAULT_WEIGHT_SETTINGS, birthTime?: string | null): WeightAlert[] {
  if (isDeadKitten(kitten)) return [];
  const all = analyseKittenWeighings(kitten, birthDate, settings, birthTime);
  const latest = all.at(-1);
  if (!latest) return [];
  const recent = (date: string) => {
    const age = daysBetween(date, format(today, 'yyyy-MM-dd'));
    return age >= 0 && age <= 2;
  };
  if (!recent(latest.date)) {
    if (!settings.reminders) return [];
    const elapsed = latest.time ? (today.getTime()-parseISO(`${latest.date}T${latest.time}`).getTime())/3600000 : daysBetween(latest.date,format(today,'yyyy-MM-dd'))*24;
    return elapsed >= settings.reminderHours ? [{kind:'overdue',level:'yellow',title:'Tid for veiing',message:`Siste registrerte veiing er eldre enn ${settings.reminderHours} timer${latest.time?'': ' (dato-basert vurdering)'}.`,weighing:latest}] : [];
  }

  const alerts: WeightAlert[] = [];
  const elapsedHours = latest.time ? (today.getTime()-parseISO(`${latest.date}T${latest.time}`).getTime())/3600000 : daysBetween(latest.date,format(today,'yyyy-MM-dd'))*24;
  if(settings.reminders && elapsedHours>=settings.reminderHours) alerts.push({kind:'overdue',level:'yellow',title:'Tid for veiing',message:`Mer enn ${settings.reminderHours} timer siden siste veiing${latest.time?'':' (dato-basert vurdering)'}.`,weighing:latest});
  const birth = kitten.birth_weight;
  const age = weighingAgeDays(latest,birthDate,birthTime);
  const useAgeRules = age !== null && age >= 0;
  if (!useAgeRules && birth && birth < 63) {
    alerts.push({ kind: 'birth-weight', level: 'red', title: 'Svært lav fødselsvekt', message: 'Under 63 g – høy risiko. Følg ekstra tett og snakk med veterinær.', weighing: latest });
  }
  if (birth && (latest.weight - birth) / birth <= -settings.criticalLossPercent/100) {
    alerts.push({ kind: 'birth-loss', level: 'red', title: '🚨 Kritisk vekttap fra fødselsvekt', message: `Vekttap på ${settings.criticalLossPercent} % eller mer fra fødselsvekt – kontakt veterinær umiddelbart.`, weighing: latest });
  }
  if (latest.dropAlert && !(alerts.some(a=>a.kind==='birth-loss') && latest.sincePrevious?.ref.birth)) alerts.push(latest.dropAlert);
  // A weighing too soon for a new daily judgement does not clear the latest one.
  const judged = latest.daily ? latest : [...all].reverse().find((w) => w.daily);
  if (judged?.dailyAlert && daysBetween(judged.date, latest.date) <= 1 && !(age!==null&&age>=28&&judged.daily!.grams>0)) {
    // Compared with the same weighing, the drop already says it.
    if (!(judged === latest && ((latest.dropAlert && latest.daily?.ref === latest.sincePrevious?.ref) || (alerts.some(a=>a.kind==='birth-loss') && latest.daily?.ref.birth)))) alerts.push(judged.dailyAlert);
  }
  if(age!==null && age>=28 && latest.weekly) {
    const c=latest.weekly;const low=c.grams<=0||gainBelowRule(c.grams,c.percent,settings.gainRules?.older??DEFAULT_GAIN_RULES.older);
    const alreadySaid=alerts.some(a=>a.comparison?.ref.date===c.ref.date&&a.comparison?.ref.time===c.ref.time&&a.comparison?.ref.weight===c.ref.weight);
    if(low&&!alreadySaid) alerts.push({kind:'weekly',level:c.grams<=0?'red':'yellow',title:c.grams<=0?'Stopp eller nedgang over omtrent én uke':'Lavere enn valgt ukesøkning',message:c.grams<=0?'Ingen økning eller vektnedgang over uken. Følg opp med veterinær.':'Under kattungens valgte veiledende ukesgrense.',weighing:latest,comparison:c});
  }
  const dailyRows = all.filter((w,i)=>w.daily && all[i+1]?.date !== w.date && daysBetween(w.date,latest.date)>=0 && daysBetween(w.date,latest.date)<=2);
  const lastTwo=dailyRows.slice(-2);
  const lowTwo=lastTwo.length===2 && daysBetween(lastTwo[0].date,lastTwo[1].date)===1 && lastTwo.every(w=>w.dailyAlert && w.status && w.status!=='green');
  const lastThree=dailyRows.slice(-3);
  const declining=(age===null||age<28)&&lastThree.length===3 && daysBetween(lastThree[0].date,lastThree[1].date)===1 && daysBetween(lastThree[1].date,lastThree[2].date)===1 && lastThree[0].daily!.grams>lastThree[1].daily!.grams && lastThree[1].daily!.grams>lastThree[2].daily!.grams;
  const repeated=all.filter(w=>w.dropAlert && daysBetween(w.date,latest.date)>=0 && daysBetween(w.date,latest.date)<=2).length>=2;
  const reasons=[lowTwo?'Lavere enn anbefalt økning to døgn på rad.':'',declining?'Vektøkningen avtar tre døgn på rad.':'',repeated?'Flere vektnedganger er registrert de siste tre dagene.':''].filter(Boolean);
  if(reasons.length) alerts.push({kind:'trend',level:'yellow',title:'Utvikling over tid – følg opp',message:reasons.join(' '),weighing:latest});
  if(age!==null && age>=14 && age<28 && birth && !all.some(w=>w.weight>=birth*2)) alerts.push({kind:'doubling',level:'yellow',title:'Fødselsvekten er ikke doblet',message:'Ikke registrert dobbel fødselsvekt innen 14 døgn. Følg opp utviklingen med veterinær.',weighing:latest});
  if (!alerts.length && !useAgeRules && birth && birth < 90) {
    alerts.push({ kind: 'birth-weight', level: 'yellow', title: 'Lav fødselsvekt', message: 'Fødselsvekt under 90 g – risikokattunge, tettere oppfølging.', weighing: latest });
  }
  return alerts;
}

export function formatWeighingMoment(w: Weighing): string {
  return `${format(parseISO(w.date), 'dd.MM')}${w.time ? ` kl. ${w.time}` : ''}`;
}

export function formatWeightChange({ grams, percent }: WeighingComparison): string {
  const sign = grams > 0 ? '+' : '';
  const number = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
  return `${sign}${number(grams)} g (${sign}${number(percent)} %)`;
}

/** The real time between two weighings, or the number of days when a clock time is missing. */
export function formatWeighingInterval(comparison: WeighingComparison, date: string): string {
  const { minutes, ref } = comparison;
  if (minutes !== null) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours ? `${hours} t` : '', rest || !hours ? `${rest} min` : ''].filter(Boolean).join(' ');
  }
  const days = daysBetween(ref.date, date);
  const span = days === 0 ? 'samme dag' : days === 1 ? '1 dag' : `${days} dager`;
  return `${span}, klokkeslett mangler`;
}
