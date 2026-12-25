/** What a foster-only account may open, and how "entered by" is worded. */

/** A foster home works only with the shared cat and her litters; it never adds or edits a cat. */
export function fosterMayOpen(path: string, hasRecordAccess = false): boolean {
  if (path === '/cats/new' || /^\/cats\/[^/]+\/edit\/?$/.test(path)) return false;
  if (path === '/judging-results/new' || /^\/judging-results\/[0-9a-f-]{36}\/edit\/?$/i.test(path)) return hasRecordAccess;
  if (/^\/judging-results\/[0-9a-f-]{36}\/?$/i.test(path)) return true;
  return /^\/(cats|litters)(\/|$)/.test(path);
}

/**
 * The line shown under something another person entered; nothing for one's own entries
 * and for entries from before sharing existed.
 */
export function enteredByLabel(
  createdBy: string | null | undefined,
  me: string | null | undefined,
  people: Record<string, string>,
  viewerIsFoster: boolean,
  verb: 'Lagt inn' | 'Sist endret' = 'Lagt inn',
): string | null {
  if (!createdBy || !me || createdBy === me) return null;
  const name = people[createdBy];
  if (name) return `${verb} av ${name}`;
  return viewerIsFoster ? `${verb} av en annen` : `${verb} av tidligere fôrvert`;
}

/** Unknown ownership stays restricted until the owner-only read has completed. */
export function sharedRecordAccess(fosterOnly: boolean, me: string | null, owner: string | null | undefined, hasRecord: boolean) {
  return fosterOnly || (hasRecord && (!me || !owner || owner !== me));
}
