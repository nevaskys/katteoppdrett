export function catWeightPayload(date: string, weight: string, notes: string) {
  const text = weight.trim().replace(',', '.');
  const kg = text ? Number(text) : null;
  if (!date) throw new Error('Velg dato.');
  if (kg !== null && (!Number.isFinite(kg) || kg <= 0 || kg >= 10000)) {
    throw new Error('Skriv en gyldig vekt i kg.');
  }
  if (kg === null && !notes.trim()) throw new Error('Legg inn vekt eller et notat.');
  return { entry_date: date, weight_kg: kg, notes: notes.trim() || null };
}