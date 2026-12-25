import { describe, expect, it } from 'vitest';
import { identityLine, monthsAfter, hdSummary, healthFileLabel, healthFileName, healthFormError, healthPayload, HealthForm } from './catHealth';

const form = (over: Partial<HealthForm>): HealthForm => ({ kind: 'dna', date: '2026-12-01', title: '', result: '', hdLeft: '', hdRight: '', notes: '', chipNumber: '', passportNumber: '', remindDate: '', ...over });

describe('cat health records', () => {
  it('names both hips in an HD result', () => {
    expect(hdSummary('normal', 'grade1')).toBe('Venstre: Normal · Høyre: Grad 1');
    expect(hdSummary('grade2', null)).toBe('Venstre: Grad 2 · Høyre: ikke oppgitt');
  });

  it('stores left and right hip separately and nothing else for HD', () => {
    expect(healthPayload(form({ kind: 'hd', hdLeft: 'normal', hdRight: 'borderline', title: 'x', result: 'y' }))).toMatchObject({
      kind: 'hd', title: 'HD-røntgen', hd_left: 'normal', hd_right: 'borderline', result: null,
    });
  });

  it('needs at least one hip for HD and a title for other records', () => {
    expect(healthFormError(form({ kind: 'hd' }))).not.toBeNull();
    expect(healthFormError(form({ kind: 'hd', hdRight: 'normal' }))).toBeNull();
    expect(healthFormError(form({ kind: 'other' }))).not.toBeNull();
  });

  it('keeps a vaccination free: any name, no date required, no hip fields', () => {
    expect(healthFormError(form({ kind: 'vaccination', date: '' }))).toBeNull();
    expect(healthPayload(form({ kind: 'vaccination', date: '', title: ' Rabies ', hdLeft: 'normal' }))).toMatchObject({
      title: 'Rabies', record_date: null, hd_left: null,
    });
    expect(healthPayload(form({ kind: 'vaccination' })).title).toBe('Vaksine');
  });

  it('keeps the lab name and result of a DNA report', () => {
    expect(healthPayload(form({ title: 'MyCatDNA', result: 'PKdef N/N' }))).toMatchObject({ title: 'MyCatDNA', result: 'PKdef N/N' });
  });

  it('keeps ID and passport number only on a passport record', () => {
    expect(healthPayload(form({ kind: 'passport', title: 'x', chipNumber: ' 578000123456789 ', passportNumber: 'NO123', remindDate: '2027-01-01' }))).toMatchObject({
      title: 'Pass', chip_number: '578000123456789', passport_number: 'NO123', remind_date: null,
    });
    expect(healthPayload(form({ kind: 'dna', chipNumber: '1' })).chip_number).toBeNull();
    expect(identityLine('578', 'NO123')).toBe('ID-nummer 578 · Passnummer NO123');
    expect(identityLine(null, '')).toBe('');
  });

  it('stores the reminder the breeder chose, with 12 months only as a shortcut', () => {
    expect(healthPayload(form({ kind: 'vaccination' })).remind_date).toBeNull();
    expect(healthPayload(form({ kind: 'vaccination', remindDate: '2028-12-01' })).remind_date).toBe('2028-12-01');
    expect(monthsAfter('2026-12-22', 12)).toBe('2027-12-22');
    expect(monthsAfter('2028-02-29', 12)).toBe('2029-02-28');
    expect(healthFormError(form({ kind: 'vaccination', remindDate: '2026-12-01' }))).not.toBeNull();
    expect(healthFormError(form({ kind: 'vaccination', remindDate: '2027-12-01' }))).toBeNull();
  });

  it('keeps a dated veterinary epicrisis without creating a vaccine reminder', () => {
    expect(healthPayload(form({ kind: 'veterinary', date: '2026-12-25', title: ' Kontroll ', result: ' Veterinærens oppsummering ', notes: ' Oppfølging ', remindDate: '2027-01-01' }))).toMatchObject({
      kind: 'veterinary', record_date: '2026-12-25', title: 'Kontroll', result: 'Veterinærens oppsummering', notes: 'Oppfølging', remind_date: null,
    });
    expect(healthPayload(form({ kind: 'veterinary' })).title).toBe('Veterinærbesøk');
  });

  it('shows the original file name', () => {
    const stored = `uid/cat/1766230000000-ab12cd-${healthFileName('Felome rapport ø.pdf')}`;
    expect(healthFileLabel(stored)).toBe('Felome_rapport_.pdf');
  });
});
