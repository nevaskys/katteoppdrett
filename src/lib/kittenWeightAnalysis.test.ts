import { describe, expect, it } from 'vitest';
import { activeWeightAlerts, analyseKittenWeighings, formatWeighingInterval } from './kittenWeightAnalysis';

const day = (date: string, ...readings: [number, string?][]) => ({
  date,
  weight: readings[readings.length - 1][0],
  readings: readings.map(([weight, time]) => ({ weight, ...(time ? { time } : {}) })),
});
const kitten = (...weight_log: ReturnType<typeof day>[]) => ({ birth_weight: null, weight_log });
const at = (date: string) => new Date(`${date}T23:00:00`);

describe('flere veiinger samme dag', () => {
  it('beholder alle veiinger og regner endring fra forrige med faktisk tid', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-20', [200, '08:00'], [195, '14:30'], [206, '20:00'])));
    expect(rows.map((r) => r.sincePrevious?.grams)).toEqual([undefined, -5, 11]);
    expect(formatWeighingInterval(rows[1].sincePrevious!, rows[1].date)).toBe('6 t 30 min');
    expect(rows[1].dropAlert).not.toBeNull();
  });

  it('sammenligner hver veiing med den nærmest 24 timer før', () => {
    const rows = analyseKittenWeighings(kitten(
      day('2026-12-19', [180, '07:00'], [188, '13:00'], [196, '21:00']),
      day('2026-12-20', [200, '08:00'], [210, '20:00']),
    ));
    expect(rows[3].daily).toMatchObject({ basis: '24h', minutes: 25 * 60, ref: { time: '07:00' } });
    expect(rows[4].daily).toMatchObject({ basis: '24h', minutes: 23 * 60, ref: { time: '21:00' } });
  });

  it('skiller nedgang siden forrige veiing fra for lite økning over et døgn', () => {
    const k = kitten(day('2026-12-19', [200, '20:00']), day('2026-12-20', [215, '12:00'], [204, '20:00']));
    expect(activeWeightAlerts(k, null, at('2026-12-20')).map((a) => a.kind)).toEqual(['drop', 'daily']);
  });

  it('beholder døgnvarselet når neste veiing kommer for tidlig til en ny døgnvurdering', () => {
    const k = kitten(day('2026-12-18', [199, '20:00']), day('2026-12-19', [200, '20:00']), day('2026-12-20', [205, '06:00']));
    expect(activeWeightAlerts(k, null, at('2026-12-20')).map((a) => a.kind)).toEqual(['daily']);
  });

  it('bruker bare dato når klokkeslett mangler, aldri som 24-timersberegning', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-19', [200]), day('2026-12-20', [199], [230])));
    expect(rows[1].daily).toBeNull(); // bare dagens siste sammenlignes dag for dag
    expect(rows[2].daily).toMatchObject({ basis: 'day', minutes: null, grams: 30 });
    expect(rows[2].time).toBeUndefined();
  });

  it('dikter ikke opp 24 timer når dagen før bare har klokkeslett svært kort tid tilbake', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-19', [200, '23:00']), day('2026-12-20', [201, '01:00'])));
    expect(rows[1].daily).toBeNull();
    expect(rows[1].dailyAlert).toBeNull();
  });
});
