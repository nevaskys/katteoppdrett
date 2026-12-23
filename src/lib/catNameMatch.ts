/** Compare typography, not approximate names: never match Venus to Venus Junior. */
export function normalizeCatName(name: string): string {
  return name.normalize('NFKC').replace(/[’‘ʼ`´]/g, "'").replace(/\s+/g, ' ').trim().toLocaleLowerCase('nb');
}

function withoutTitles(name: string): string {
  return normalizeCatName(name).split(' ').filter((word) =>
    !/^(?:ch|kch|pr|ic|ip|gic|gip|sc|sp|ec|ep|jw|dvm|dsm|dm)$/.test(word)
  ).join(' ');
}

export function matchCatName<T extends { name: string }>(cats: T[], name: string): T | undefined {
  const normalized = normalizeCatName(name);
  if (!normalized) return undefined;
  const exact = cats.filter((cat) => normalizeCatName(cat.name) === normalized);
  const matches = exact.length ? exact : cats.filter((cat) => withoutTitles(cat.name) === withoutTitles(name));
  if (matches.length > 1) throw new Error('Flere katter har samme navn. Velg riktig katt før du leser diplomet igjen.');
  return matches[0];
}