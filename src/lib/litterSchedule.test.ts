import { resolveMilestones, toIsoDate } from './litterSchedule';

const BIRTH = '2026-01-01';
const byId = (overrides: Record<string, string> = {}) =>
  Object.fromEntries(resolveMilestones(BIRTH, overrides).map((m) => [m.id, m]));

describe('litter schedule', () => {
  it('has exactly two vet visits', () => {
    expect(resolveMilestones(BIRTH).filter((m) => m.category === 'Veterinær').map((m) => m.id)).toEqual(['vet-1', 'vet-2']);
  });

  it('first vet visit (first vaccine) defaults to week 9', () => {
    expect(toIsoDate(byId()['vet-1'].date)).toBe('2026-03-05'); // +63 days
  });

  it('second vet visit includes second vaccine, ID chip and a mandatory health certificate', () => {
    const vet2 = byId()['vet-2'];
    expect(vet2.task).toMatch(/andre vaksine/i);
    expect(vet2.task).toMatch(/ID-chip/);
    expect(vet2.task).toMatch(/helseattest/i);
    expect(vet2.type).toBe('required');
  });

  it('NRR deadline is 12 weeks and delivery is 14 weeks', () => {
    const m = byId();
    expect(toIsoDate(m['nrr-registration'].date)).toBe('2026-03-26'); // +84
    expect(toIsoDate(m['delivery'].date)).toBe('2026-04-09'); // +98
  });

  it('second visit follows an edited first visit', () => {
    expect(toIsoDate(byId({ 'vet-1': '2026-03-12' })['vet-2'].date)).toBe('2026-04-09');
  });

  it('warns when a vet visit is after delivery or NRR is past 12 weeks', () => {
    const m = byId({ 'vet-2': '2026-04-15', 'nrr-registration': '2026-03-30' });
    expect(m['vet-2'].warning).toBe('Etter levering');
    expect(m['nrr-registration'].warning).toMatch(/fristen/);
    expect(byId()['vet-2'].warning).toBeNull();
  });

  it('purchase contract is not a timeline deadline', () => {
    expect(resolveMilestones(BIRTH).some((m) => /kontrakt/i.test(m.task))).toBe(false);
  });
});
