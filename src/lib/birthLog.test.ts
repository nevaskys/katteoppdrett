import { describe, expect, it } from 'vitest';
import {
  birthDateOf,
  birthSummary,
  emptyBirthLog,
  formatClock,
  formatDuration,
  gestationDay,
  kittenBirthNote,
  parseBirthLog,
  registerPlacenta,
  type BirthKitten,
} from './birthLog';

const at = (day: number, h: number, m: number, s = 0) => new Date(2026, 11, day, h, m, s).toISOString();
const kitten = (id: string, bornAt: string, extra: Partial<BirthKitten> = {}): BirthKitten => ({
  id, bornAt, gender: null, presentation: null, weight: null, placentaAt: null,
  firstNursingAt: null, complicationType: null, complicationNotes: null, ...extra,
});

const log = {
  ...emptyBirthLog(),
  firstSignsAt: at(19, 23, 32),
  kittens: [
    kitten('1', at(20, 0, 34), { placentaAt: at(20, 0, 40) }),
    kitten('2', at(20, 1, 12), { placentaAt: at(20, 1, 20) }),
    kitten('3', at(20, 1, 48), { placentaAt: at(20, 1, 55) }),
    kitten('4', at(20, 2, 14)),
  ],
};

describe('Fødselsmodus', () => {
  it('viser fødte kattunger, morkaker, varighet og tid siden siste kattunge', () => {
    const summary = birthSummary(log, new Date(2026, 11, 20, 2, 56, 18));
    expect(summary.status).toBe('ongoing');
    expect(summary.born).toBe(4);
    expect(summary.placentas).toBe(3);
    expect(formatDuration(summary.durationMs!)).toBe('03 t 24 min');
    expect(formatClock(summary.sinceLastKittenMs!)).toBe('00:42:18');
  });

  it('er ikke startet før noe er registrert', () => {
    const summary = birthSummary(emptyBirthLog(), new Date());
    expect(summary.status).toBe('not_started');
    expect(summary.durationMs).toBeNull();
    expect(summary.sinceLastKittenMs).toBeNull();
  });

  it('stopper klokken når fødselen er avsluttet', () => {
    const summary = birthSummary({ ...log, endedAt: at(20, 3, 0) }, new Date(2026, 11, 21, 12, 0));
    expect(summary.status).toBe('finished');
    expect(formatDuration(summary.durationMs!)).toBe('03 t 28 min');
    expect(summary.sinceLastKittenMs).toBeNull();
  });

  it('legger neste morkake på første kattunge som mangler en, og aldri flere enn kattunger', () => {
    const next = registerPlacenta(log, at(20, 2, 30));
    expect(next.kittens.map(k => !!k.placentaAt)).toEqual([true, true, true, true]);
    expect(registerPlacenta(next, at(20, 2, 40))).toBe(next);
  });

  it('setter kullets fødselsdato til datoen for første kattunge, også når fødselen startet dagen før', () => {
    expect(birthDateOf(log)).toBe('2026-12-20');
    expect(birthDateOf(emptyBirthLog())).toBeNull();
  });

  it('lager notatet som følger kattungen', () => {
    expect(kittenBirthNote(kitten('1', at(20, 0, 34), { presentation: 'hind', placentaAt: at(20, 0, 40), firstNursingAt: at(20, 1, 5) })))
      .toBe('Født kl. 00:34 · Bakbeina først · Morkake kl. 00:40 · Første diegivning kl. 01:05');
    expect(kittenBirthNote(kitten('2', at(20, 1, 12)))).toBe('Født kl. 01:12');
  });

  it('regner drektighetsdag fra første parring, med parringsdagen som dag 0, og gjetter ikke uten dato', () => {
    expect(gestationDay('2026-10-16', new Date(2026, 11, 20, 2, 0))).toBe(65);
    expect(gestationDay('2026-12-20', new Date(2026, 11, 20, 2, 0))).toBe(0);
    expect(gestationDay(null, new Date())).toBeNull();
  });

  it('tåler en tom eller ukjent lagret logg', () => {
    expect(parseBirthLog({})).toEqual(emptyBirthLog());
    expect(parseBirthLog(null)).toEqual(emptyBirthLog());
    expect(parseBirthLog({ kittens: [{ id: 'x' }], contractions: [1, 'a'] }).kittens).toEqual([]);
  });
});
