import { describe, expect, it } from 'vitest';
import { commonWeightTime, kittenWeightSeries, kittenWeightAge } from './kittenWeightSeries';

describe('age on the weighing date', () => {
  it('counts only complete weeks, starting at zero on birth', () => {
    expect(kittenWeightAge('2026-12-01', '2026-12-01')).toBe('0 uker');
    expect(kittenWeightAge('2026-12-08', '2026-12-01')).toBe('1 uke');
    expect(kittenWeightAge('2026-12-09', '2026-12-01')).toBe('1 uke');
    expect(kittenWeightAge('2026-12-25', '2026-12-01')).toBe('3 uker');
  });
  it('labels a week only on its first weighing, including repeated dates', () => {
    expect(kittenWeightAge('2026-12-08', '2026-12-01', '2026-12-07')).toBe('1 uke');
    expect(kittenWeightAge('2026-12-08', '2026-12-01', '2026-12-08')).toBe('');
    expect(kittenWeightAge('2026-12-14', '2026-12-01', '2026-12-08')).toBe('');
    expect(kittenWeightAge('2026-12-15', '2026-12-01', '2026-12-14')).toBe('2 uker');
  });
  it('does not guess when birth is missing, invalid or after weighing', () => {
    expect(kittenWeightAge('2026-12-25')).toBe('');
    expect(kittenWeightAge('invalid', '2026-12-01')).toBe('');
    expect(kittenWeightAge('2026-11-30', '2026-12-01')).toBe('');
  });
  it('uses calendar days across daylight-saving boundaries', () => {
    expect(kittenWeightAge('2026-03-30', '2026-03-23')).toBe('1 uke');
  });
});

describe('kittenWeightSeries', () => {
  it('starts with the birth weight and sorts the days', () => {
    const series = kittenWeightSeries(
      { birth_weight: 95, weight_log: [{ date: '2026-11-27', weight: 120 }, { date: '2026-11-26', weight: 104 }] },
      '2026-11-25',
    );
    expect(series).toEqual([
      { date: '2026-11-25', weight: 95 },
      { date: '2026-11-26', weight: 104 },
      { date: '2026-11-27', weight: 120 },
    ]);
  });

  it('uses the logged weight when the birth date is already in the log', () => {
    const series = kittenWeightSeries({ birth_weight: 95, weight_log: [{ date: '2026-11-25', weight: 99 }] }, '2026-11-25');
    expect(series).toEqual([{ date: '2026-11-25', weight: 99 }]);
  });

  it('keeps an optional clock time with the saved weight', () => {
    expect(kittenWeightSeries({ birth_weight: null, weight_log: [{ date: '2026-11-25', weight: 99, time: '08:30' }] })).toEqual([
      { date: '2026-11-25', weight: 99, time: '08:30' },
    ]);
  });

  it('prefills a shared time only when every saved entry has the same time', () => {
    const kittens = [
      { weight_log: [{ date: '2026-11-25', time: '08:30' }] },
      { weight_log: [{ date: '2026-11-25', time: '08:30' }] },
    ];
    expect(commonWeightTime(kittens, '2026-11-25')).toBe('08:30');
    kittens[1].weight_log[0].time = '09:00';
    expect(commonWeightTime(kittens, '2026-11-25')).toBe('');
    kittens[1].weight_log[0].time = undefined;
    expect(commonWeightTime(kittens, '2026-11-25')).toBe('');
  });
});
