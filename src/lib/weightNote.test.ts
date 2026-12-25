import { describe, expect, it } from 'vitest';
import { changeWeightReading, dayWeight, matchKittenId, mergeNoteIntoWeights, parseWeightsText, mergeManualWeight, weightReadings } from './weightNote';

describe('separate manual weighings', () => {
  it('adds a new time and corrects the same time without duplicating or losing other readings', () => {
    const original = [{ date: '2026-12-25', weight: 120, time: '08:30' }];
    const twice = mergeManualWeight(original, '2026-12-25', 130, '18:45');
    expect(weightReadings(twice[0])).toEqual([{ weight: 120, time: '08:30' }, { weight: 130, time: '18:45' }]);
    const corrected = mergeManualWeight(twice, '2026-12-25', 121, '08:30');
    expect(weightReadings(corrected[0])).toEqual([{ weight: 121, time: '08:30' }, { weight: 130, time: '18:45' }]);
    expect(corrected[0].weight).toBe(130);
    expect(mergeManualWeight(corrected, '2026-12-25', 121, '08:30')).toEqual(corrected);
  });
  it('keeps optional untimed readings and does not duplicate an unchanged daily value', () => {
    const log = mergeManualWeight([{ date: '2026-12-25', weight: 120 }], '2026-12-25', 130);
    expect(weightReadings(log[0])).toEqual([{ weight: 120 }, { weight: 130 }]);
    expect(mergeManualWeight(log, '2026-12-25', 130)).toEqual(log);
  });
  it('keeps all imported readings and other dates, also on the birth date', () => {
    const other = { date: '2026-12-26', weight: 140, weights: [135, 140] };
    const log = mergeManualWeight([{ date: '2026-12-25', weight: 110, weights: [100, 105, 110] }, other], '2026-12-25', 120, '12:00');
    expect(log[0].weights).toEqual([100, 105, 110, 120]);
    expect(log[1]).toEqual(other);
    expect(log[0]).not.toHaveProperty('birthWeight');
  });
});

describe('weight note', () => {
  it('reads several weighings per day and skips dashes', () => {
    expect(parseWeightsText('97/94/96')).toEqual([97, 94, 96]);
    expect(parseWeightsText('120/—/ 125')).toEqual([120, 125]);
    expect(parseWeightsText('148/')).toEqual([148]);
    expect(parseWeightsText('—/—/—')).toEqual([]);
  });

  it('uses the last weighing of the day as the day weight', () => {
    expect(dayWeight([97, 94, 96])).toBe(96);
    expect(dayWeight([])).toBeNull();
  });

  it('puts each row on the kitten with the same name, else colour, else nobody', () => {
    const kittens = [
      { id: 'a', name: 'RØD', color: null },
      { id: 'b', name: 'Grønn ♂', color: null },
      { id: 'c', name: null, color: 'blå' },
    ];
    expect(matchKittenId('rød', kittens)).toBe('a');
    expect(matchKittenId('GRØNN', kittens)).toBe('b');
    expect(matchKittenId('BLÅ', kittens)).toBe('c');
    expect(matchKittenId('ROSA', kittens)).toBeNull();
  });

  it('does not guess when two kittens share the name', () => {
    const kittens = [
      { id: 'a', name: 'RØD', color: null },
      { id: 'b', name: 'rød', color: null },
    ];
    expect(matchKittenId('RØD', kittens)).toBeNull();
  });

  it('takes the first weighing on the birth date as birth weight and keeps every weighing', () => {
    const result = mergeNoteIntoWeights(
      { birthWeight: null, weightLog: [] },
      [
        { date: '2026-11-25', weights: [98, 99] },
        { date: '2026-11-26', weights: [97, 94, 96] },
      ],
      '2026-11-25',
    );
    expect(result.birthWeight).toBe(98);
    expect(result.weightLog).toEqual([
      { date: '2026-11-25', weight: 99, weights: [98, 99] },
      { date: '2026-11-26', weight: 96, weights: [97, 94, 96] },
    ]);
  });

  it('keeps everything already registered when a note has the same day', () => {
    const result = mergeNoteIntoWeights(
      {
        birthWeight: 90,
        weightLog: [
          { date: '2026-11-26', weight: 80 },
          { date: '2026-11-30', weight: 140, time: '08:30' },
        ],
      },
      [
        { date: '2026-11-26', weights: [97, 96] },
        { date: '2026-11-27', weights: [] },
      ],
      '2026-11-25',
    );
    expect(result.birthWeight).toBe(90);
    expect(result.weightLog).toEqual([
      { date: '2026-11-26', weight: 96, weights: [80, 97, 96], readings: [{ weight: 80 }, { weight: 97 }, { weight: 96 }] },
      { date: '2026-11-30', weight: 140, time: '08:30' },
    ]);
  });

  it('does not add the same note twice, keeps clock times and an existing birth weight', () => {
    const existing = { birthWeight: 90, weightLog: [{ date: '2026-11-25', weight: 96, time: '18:45' }] };
    const note = [{ date: '2026-11-25', weights: [97, 96] }];
    const once = mergeNoteIntoWeights(existing, note, '2026-11-25');
    expect(once.birthWeight).toBe(90);
    expect(weightReadings(once.weightLog[0])).toEqual([{ weight: 97 }, { weight: 96, time: '18:45' }]);
    expect(mergeNoteIntoWeights(once, note, '2026-11-25')).toEqual(once);
  });
});

describe('changing exactly one weighing', () => {
  const log = [{ date: '2026-12-25', weight: 130, readings: [{ weight: 120, time: '08:30' }, { weight: 130, time: '18:45' }] }, { date: '2026-12-26', weight: 140 }];
  const target = { date: '2026-12-25', index: 1, reading: { weight: 130, time: '18:45' } };
  it('deletes only the selected weighing and recalculates the daily value', () => {
    expect(changeWeightReading(log, target)).toEqual([{ date: '2026-12-25', weight: 120, time: '08:30' }, log[1]]);
    expect(log[0].readings).toHaveLength(2);
  });
  it('removes the day only when its last weighing is deleted', () => {
    expect(changeWeightReading([log[1]], { date: '2026-12-26', index: 0, reading: { weight: 140 } })).toEqual([]);
  });
  it('edits weight and time without duplicating a weighing', () => {
    const changed = changeWeightReading(log, target, { date: target.date, weight: 135, time: '19:00' });
    expect(weightReadings(changed[0])).toEqual([{ weight: 120, time: '08:30' }, { weight: 135, time: '19:00' }]);
    expect(changed[0].weight).toBe(135);
    expect(changed[1]).toEqual(log[1]);
  });
  it('moves a weighing to another date while preserving both days', () => {
    const changed = changeWeightReading(log, target, { date: '2026-12-26', weight: 135, time: '19:00' });
    expect(weightReadings(changed[0])).toEqual([{ weight: 120, time: '08:30' }]);
    expect(weightReadings(changed[1])).toEqual([{ weight: 140 }, { weight: 135, time: '19:00' }]);
  });
  it('edits an untimed imported weighing by its position', () => {
    const imported = [{ date: target.date, weight: 110, weights: [100, 105, 110] }];
    const changed = changeWeightReading(imported, { date: target.date, index: 1, reading: { weight: 105 } }, { date: target.date, weight: 106 });
    expect(changed[0].weights).toEqual([100, 106, 110]);
  });
  it('rejects a changed target, invalid weight and duplicate time', () => {
    expect(() => changeWeightReading(log, { ...target, reading: { weight: 1 } })).toThrow('endret');
    expect(() => changeWeightReading(log, target, { date: target.date, weight: 0 })).toThrow('større enn null');
    expect(() => changeWeightReading(log, target, { date: target.date, weight: 140, time: '08:30' })).toThrow('allerede');
  });
});
