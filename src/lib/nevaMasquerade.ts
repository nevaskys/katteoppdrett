const NEVA_BASE_COLOURS = ['n', 'a', 'd', 'e', 'f', 'g'] as const;
const WHITE_CODES = ['01', '02', '03', '09'];
const PATTERN_CODES = ['11', '12', '21', '22', '23', '24', '25'];
const EYE_CODES = ['61', '62', '63', '64'];

export type NevaBaseColour = (typeof NEVA_BASE_COLOURS)[number];

/**
 * Validates the colour and pattern parts of a NEM EMS code against the
 * FIFe SIB/NEM colour variety groups supplied for the app (01.07.2026).
 * Returns a Norwegian, user-facing error, or null when the code is valid.
 */
export function getNevaMasqueradeEmsError(emsCode: string): string | null {
  const normalized = emsCode
    .trim()
    .toLowerCase()
    .replace(/[*_,]/g, ' ')
    .replace(/\s+/g, ' ');

  if (!normalized) return null;

  const tokens = normalized.split(' ');
  if (tokens.shift() !== 'nem') {
    return 'EMS-koden for Neva Masquerade må begynne med NEM.';
  }

  const baseToken = tokens.shift();
  const baseMatch = baseToken?.match(/^([nadefg])(su|[yus])?$/);
  if (!baseMatch) {
    return 'Grunnfargen må være n, a, d, e, f eller g for Neva Masquerade.';
  }

  const base = baseMatch[1] as NevaBaseColour;
  let modifier = baseMatch[2] || '';
  if (!modifier && ['y', 'u', 's', 'su'].includes(tokens[0])) {
    modifier = tokens.shift() || '';
  }

  let white = '';
  let pattern = '';
  let eye = '';
  let point = '';

  for (const token of tokens) {
    if (WHITE_CODES.includes(token)) {
      if (white) return 'EMS-koden kan bare inneholde én kode for hvitt.';
      white = token;
    } else if (PATTERN_CODES.includes(token)) {
      if (pattern) return 'EMS-koden kan bare inneholde én tabby-/mønsterkode.';
      pattern = token;
    } else if (EYE_CODES.includes(token)) {
      if (eye) return 'EMS-koden kan bare inneholde én øyefargekode.';
      eye = token;
    } else if (token === '33') {
      if (point) return 'EMS-koden kan bare inneholde 33 én gang.';
      point = token;
    } else {
      return `Koden «${token}» er ikke blant de tillatte fargene og mønstrene for Neva Masquerade.`;
    }
  }

  const isRedOrCream = base === 'd' || base === 'e';
  if (isRedOrCream && (modifier === 'u' || modifier === 'su')) {
    return 'Corin og sølv corin er ikke tillatt for rød eller krem i listen.';
  }

  if (modifier === 'su' && white) {
    return 'Sølv corin med hvitt gjelder kun SIB, ikke Neva Masquerade.';
  }

  if (['y', 'u', 'su'].includes(modifier) && !pattern) {
    return 'Golden, corin og sølv corin må ha en godkjent tabby-/mønsterkode.';
  }

  if (pattern) {
    const allowedPatterns = modifier
      ? ['11', '12', '22', '23', '24', '25']
      : ['22', '23', '24', '25'];

    // 21 is listed with white, and for silver corin without white.
    if (white || modifier === 'su') allowedPatterns.push('21');

    if (!allowedPatterns.includes(pattern)) {
      return 'Dette tabby-/mønsterkoden er ikke tillatt for denne fargekombinasjonen.';
    }
  }

  return null;
}
