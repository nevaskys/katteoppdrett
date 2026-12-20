import { describe, expect, it } from 'vitest';
import { hdSummary, healthFileLabel, healthFileName, healthFormError, healthPayload, HealthForm } from './catHealth';

const form = (over: Partial<HealthForm>): HealthForm => ({ kind: 'dna', date: '2026-12-01', title: '', result: '', hdLeft: '', hdRight: '', notes: '', ...over });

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

  it('shows the original file name', () => {
    const stored = `uid/cat/1766230000000-ab12cd-${healthFileName('Felome rapport ø.pdf')}`;
    expect(healthFileLabel(stored)).toBe('Felome_rapport_.pdf');
  });
});
