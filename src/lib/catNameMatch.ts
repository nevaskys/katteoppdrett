function typographicCatName(name: string): string {
  return name.normalize('NFKC').replace(/[’‘ʼ`´]/g, "'").replace(/\s+/g, ' ').trim();
}

/** Compare typography, not approximate names: never match Venus to Venus Junior. */
export function normalizeCatName(name: string): string {
  return typographicCatName(name).toLocaleLowerCase('nb');
}

// A cattery prefix marks the start of the registered name. Everything before it
// is a title, including titles this app does not know yet (CH, KCH, WCH, ...).
function isCatteryPrefix(word: string): boolean {
  return /^\(\p{L}{1,4}\)$/u.test(word) || /^\p{L}{1,4}\*/u.test(word);
}

function cleanTitleWord(word: string): string {
  return word.replace(/[.,]/g, '');
}

// Used only when there is no cattery prefix to mark where the name starts.
function looksLikeLeadingTitle(word: string): boolean {
  const cleaned = cleanTitleWord(word);
  return cleaned.length <= 12 && /^\p{Lu}[\p{Lu}\d]*$/u.test(cleaned);
}

function looksLikeUnknownTrailingTitle(word: string): boolean {
  const cleaned = cleanTitleWord(word);
  return cleaned.length >= 3 && looksLikeLeadingTitle(word);
}

// Merit and other titles can follow the registered name. Keep the short forms
// in sync with showTitles, so they are also ignored in fully uppercase names.
const TRAILING_TITLE = /^P?(?:SC|SP|GIC|GIP|IC|IP|CH|PR|KCH|JCH|EC|EP)$|^(?:JW|DSM|DVM|DSW|DM|NW|IW|SW|WW|NSW|WCH|RW|BW)$/;

function withoutTitles(name: string): string {
  const words = typographicCatName(name).split(' ').filter(Boolean);
  if (!words.length) return '';
  const prefixIndex = words.findIndex(isCatteryPrefix);
  let start = prefixIndex > 0 ? prefixIndex : 0;
  if (prefixIndex <= 0) {
    while (start < words.length - 1 && looksLikeLeadingTitle(words[start])) start += 1;
  }

  let end = words.length;
  const hasCatteryPrefix = prefixIndex >= start;
  const registeredNameWords = hasCatteryPrefix ? 2 : 1;
  while (end - start > registeredNameWords && TRAILING_TITLE.test(cleanTitleWord(words[end - 1]))) end -= 1;

  // An unknown suffix is title-shaped only in normal mixed-case names. When the
  // whole registered name is uppercase, a suffix may equally be another name
  // word (VENUS JUNIOR), so only the known title list above is safe.
  const registeredWords = words.slice(hasCatteryPrefix ? start + 1 : start, end);
  const registeredNameIsUppercase = registeredWords.every((word) => {
    const letters = word.replace(/[^\p{L}]/gu, '');
    return letters.length > 0 && letters === letters.toLocaleUpperCase('nb');
  });
  if (!registeredNameIsUppercase) {
    while (end - start > registeredNameWords && looksLikeUnknownTrailingTitle(words[end - 1])) end -= 1;
  }
  return normalizeCatName(words.slice(start, end).join(' '));
}

export function matchCatName<T extends { name: string }>(cats: T[], name: string): T | undefined {
  const normalized = normalizeCatName(name);
  if (!normalized) return undefined;
  const exact = cats.filter((cat) => normalizeCatName(cat.name) === normalized);
  const matches = exact.length ? exact : cats.filter((cat) => withoutTitles(cat.name) === withoutTitles(name));
  if (matches.length > 1) throw new Error('Flere katter har samme navn. Velg riktig katt før du leser diplomet igjen.');
  return matches[0];
}
