import { describe, expect, it } from 'vitest';
import { statusChoice, statusChoicePayload } from './kittenStatusChoice';
import { kittenToDb } from './kittenPayload';
import { isDeadKitten } from './kittenCounts';

describe('Samlet status og dødsmerking', () => {
  it.each(['deceased', 'stillborn'] as const)('valget %s blir dødsmerking uten å slette historikk', (choice) => {
    const row = kittenToDb({ litterId: 'l', ...statusChoicePayload(choice, 'sold') });
    expect(row).toMatchObject({ status: 'sold', complication_type: choice });
    expect(isDeadKitten(row)).toBe(true);
    expect(row).not.toHaveProperty('weight_log');
    expect(row).not.toHaveProperty('complication_notes');
  });
  it('Solgt avl er egen lagret status, ikke beholdt katt i eget oppdrett', () => {
    const row = kittenToDb({ litterId: 'l', ...statusChoicePayload('sold_breeding', 'available') });
    expect(row).toMatchObject({ status: 'sold_breeding', complication_type: null });
    expect(row).not.toHaveProperty('in_breeding');
  });
  it('Ledig fjerner dødsmerking og Komplikasjoner er ikke død', () => {
    expect(statusChoicePayload('available', 'sold')).toEqual({ status: 'available', complicationType: null });
    expect(isDeadKitten(kittenToDb({ litterId: 'l', ...statusChoicePayload('complications', 'available') }))).toBe(false);
  });
  it('viser lagret merking fremfor salgsstatus, også historisk død', () => {
    expect(statusChoice({ status: 'sold', complication_type: 'died' })).toBe('deceased');
    expect(statusChoice({ status: 'available', complication_type: 'stillborn' })).toBe('stillborn');
    expect(statusChoice({ status: 'sold_breeding', complication_type: null })).toBe('sold_breeding');
  });
});