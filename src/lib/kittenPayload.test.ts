import { describe, expect, it } from 'vitest';
import { kittenToDb } from './kittenPayload';

describe('kittenToDb', () => {
  it('quick edit of name leaves EMS code, notes, buyer, status and complication untouched', () => {
    const row = kittenToDb({ litterId: 'l1', name: 'RØD', gender: 'female', color: '', birthWeight: 98 });
    expect(row).toEqual({ litter_id: 'l1', name: 'RØD', gender: 'female', color: null, birth_weight: 98 });
  });

  it('litter form save leaves birth weight and complication untouched', () => {
    const row = kittenToDb({
      litterId: 'l1', name: 'BLÅ', gender: 'male', color: '', emsCode: 'NEM a 09',
      status: 'reserved', reservedBy: 'Kari', notes: 'x',
    });
    expect(row).not.toHaveProperty('birth_weight');
    expect(row).not.toHaveProperty('complication_type');
    expect(row.status).toBe('reserved');
    expect(row.reserved_by).toBe('Kari');
  });

  it('an explicitly emptied field is cleared', () => {
    expect(kittenToDb({ litterId: 'l1', birthWeight: null, notes: '' })).toEqual({
      litter_id: 'l1', birth_weight: null, notes: null,
    });
  });
});
