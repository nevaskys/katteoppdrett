import { describe, expect, it } from 'vitest';
import { KITTEN_STATUS_LABEL, canKeepKitten, kittenStatus } from './kittenStatus';

describe('kitten status', () => {
  it('offers available, observing, reserved, sold, delivered and keeping', () => {
    expect(Object.values(KITTEN_STATUS_LABEL)).toEqual([
      'Ledig', 'Under observasjon', 'Reservert', 'Solgt', 'Solgt avl', 'Levert', 'Beholder selv',
    ]);
  });
  it('treats a missing or unknown status as available', () => {
    expect(kittenStatus(null)).toBe('available');
    expect(kittenStatus('whatever')).toBe('available');
    expect(kittenStatus('observing')).toBe('observing');
  });
  it('a kitten can only be kept once it has a name and a sex', () => {
    expect(canKeepKitten('Nessie', 'female')).toBe(true);
    expect(canKeepKitten('  ', 'female')).toBe(false);
    expect(canKeepKitten('Nessie', null)).toBe(false);
  });
});
