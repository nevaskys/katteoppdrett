import { describe, expect, it } from 'vitest';
import { kittenToDb } from './kittenPayload';

describe('kittenToDb', () => {
  it('lagrer merking og beskrivelse fra nytt kull uten å endre vektloggen', () => {
    const row = kittenToDb({ litterId: 'l1', complicationType: 'stillborn', complicationNotes: 'Født uten livstegn', notes: 'Fødselsnotat' });
    expect(row).toEqual({ litter_id: 'l1', complication_type: 'stillborn', complication_notes: 'Født uten livstegn', notes: 'Fødselsnotat' });
    expect(kittenToDb({ litterId: 'l1', name: 'Rød' })).not.toHaveProperty('complication_notes');
  });
  it('marks a kitten kept in the own cattery for breeding without clearing its history', () => {
    const row = kittenToDb({ litterId: 'l1', status: 'keeping' });
    expect(row).toEqual({ litter_id: 'l1', status: 'keeping', in_breeding: true });
    expect(row).not.toHaveProperty('weight_log');
    expect(kittenToDb({ litterId: 'l1', status: 'sold' })).not.toHaveProperty('in_breeding');
  });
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
