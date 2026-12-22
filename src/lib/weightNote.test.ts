import { describe, expect, it } from 'vitest';
import { dayWeight, matchKittenId, mergeNoteIntoWeights, parseWeightsText } from './weightNote';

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

  it('keeps days that are not in the note and replaces days that are', () => {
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
      { date: '2026-11-26', weight: 96, weights: [97, 96] },
      { date: '2026-11-30', weight: 140, time: '08:30' },
    ]);
  });
});
