// Vurderingsregler fra «Huskeliste – nyfødte Neva Masquerade» (NevaSky's).

export type WeightLevel = 'green' | 'yellow' | 'red';

export interface WeightAssessment {
  gainGrams: number | null;
  gainPercent: number | null;
  sinceBirthGrams: number | null;
  sinceBirthPercent: number | null;
  targetMin: number | null;
  targetMax: number | null;
  doubleBirth: number | null;
  doubleReached: boolean;
  level: WeightLevel | null;
  message: string | null;
}

export function assessKittenWeight(
  birth: number | null,
  previous: number | null,
  current: number | null,
): WeightAssessment {
  const valid = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

  const gainGrams = valid(previous) && valid(current) ? current - previous : null;
  const gainPercent = gainGrams !== null && valid(previous) ? (gainGrams / previous) * 100 : null;
  const sinceBirthGrams = valid(birth) && valid(current) ? current - birth : null;
  const sinceBirthPercent = sinceBirthGrams !== null && valid(birth) ? (sinceBirthGrams / birth) * 100 : null;
  const targetMin = valid(current) ? current * 0.05 : null;
  const targetMax = valid(current) ? current * 0.1 : null;
  const doubleBirth = valid(birth) ? birth * 2 : null;
  const doubleReached = doubleBirth !== null && valid(current) && current >= doubleBirth;

  let level: WeightLevel | null = null;
  let message: string | null = null;

  if (valid(birth) || gainGrams !== null) {
    if (valid(birth) && birth < 63) {
      level = 'red';
      message = 'Svært lav fødselsvekt (under 63 g) – høy risiko. Følg ekstra tett og snakk med veterinær.';
    } else if (sinceBirthPercent !== null && sinceBirthPercent <= -10) {
      level = 'red';
      message = 'Vekttap på 10 % eller mer fra fødselsvekt – kontakt veterinær.';
    } else if (gainGrams !== null && gainGrams < 0) {
      level = 'red';
      message = 'Vektnedgang siste døgn – kontakt veterinær (alarm etter første levedøgn).';
    } else if (gainGrams === 0) {
      level = 'red';
      message = 'Ingen vektøkning på 24 timer – faresignal, kontakt veterinær.';
    } else if (gainPercent !== null && gainPercent < 5) {
      level = 'yellow';
      message = 'Lav prosentvis vektøkning – ekstra oppfølging.';
    } else if (valid(birth) && birth < 90) {
      level = 'yellow';
      message = 'Fødselsvekt under 90 g – risikokattunge, tettere oppfølging.';
    } else {
      level = 'green';
      message = 'Normal utvikling.';
    }
  }

  return {
    gainGrams, gainPercent, sinceBirthGrams, sinceBirthPercent,
    targetMin, targetMax, doubleBirth, doubleReached, level, message,
  };
}
