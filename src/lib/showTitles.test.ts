import { describe, expect, it } from 'vitest';
import { classNumber, parseAwards, remainingText, showCountry, titleSummary, type ShowEntry } from './showTitles';

const e = (date: string, result: string, className: string, judge: string, show = 'NORAK'): ShowEntry =>
  ({ date, result, className, judge, show });

describe('sertifikater i resultatteksten', () => {
  it('skiller CAC, CACIB, CAGCIB og CACS', () => {
    expect([...parseAwards('EX1 CACIB BIV NOM BIS')]).toEqual(['CACIB', 'BIV', 'BIS']);
    expect([...parseAwards('EX1, CACC, BIV')]).toEqual(['CACC', 'BIV']);
    expect(parseAwards('EX1 CAGCIB').has('CAC')).toBe(false);
  });
  it('teller ikke «nominert BIS» som BIS', () => {
    expect(parseAwards('NOMINERT BIS, EX 1, NOm').has('BIS')).toBe(false);
  });
  it('leser land fra utstillingsnavnet, ellers Norge', () => {
    expect(showCountry('Spinneriet, SWEDEN')).toBe('Sverige');
    expect(showCountry('Trønderkatten Lørdag')).toBe('Norge');
  });
});

describe('vei til neste tittel', () => {
  const venus = { name: 'NO*NevaSky’s Venus', birthDate: '2026-02-11' };
  const junior = [e('2026-11-07', 'EX1 CACJ', '11', 'A'), e('2026-11-08', 'EX1 CACJ', '11', 'B')];
  it('Venus mangler ett CACJ til JCH før hun fyller 12 måneder, ikke CH', () => {
    const s = titleSummary(junior, venus, '2026-12-23');
    expect(s.next).toMatchObject({ title: 'JCH', count: 2, ageDeadline: '2027-02-11' });
    expect(remainingText(s.next!)).toBe('Mangler 1 CACJ');
  });
  it('JCH krever en tredje forskjellig dommer og kan ikke vinnes på 12-månedersdagen', () => {
    expect(titleSummary([...junior, e('2027-02-10', 'CACJ', '11', 'B')], venus, '2027-02-10').next?.title).toBe('JCH');
    expect(titleSummary([...junior, e('2027-02-10', 'CACJ', '11', 'C')], venus, '2027-02-10')).toMatchObject({ current: 'JCH', next: null });
    const expired = titleSummary([...junior, e('2027-02-11', 'CACJ', '11', 'C')], venus, '2027-02-11');
    expect(expired.next?.title).toBe('CH');
    expect(expired.juvenile.find(s => s.title === 'JCH')).toMatchObject({ count: 2, done: false });
  });
  it('aldersklassene følger eksakte kalendergrenser ved 4, 8 og 12 måneder', () => {
    for (const [date, cls] of [['2026-06-10', null], ['2026-06-11', 12], ['2026-10-10', 12], ['2026-10-11', 11], ['2027-02-10', 11], ['2027-02-11', null]] as const) {
      expect(classNumber({ date }, new Set(), venus.birthDate)).toBe(cls);
    }
    expect(titleSummary([], venus, '2026-10-10').next?.title).toBe('KCH');
    expect(titleSummary([], venus, '2026-10-11').next?.title).toBe('JCH');
  });
  it('beholder KCH som historikk og viser JCH først uten å kreve KCH for JCH', () => {
    const kitten = ['A', 'B', 'C'].map((j, i) => e(`2026-08-${10 + i}`, 'CACC', '12', j));
    const s = titleSummary([...kitten, ...junior], venus, '2026-12-23');
    expect(s.current).toBe('KCH');
    expect(s.next?.title).toBe('JCH');
    expect(s.juvenile.map(s => s.title)).toEqual(['JCH', 'KCH']);
    expect(titleSummary(junior, { ...venus, name: `JCH ${venus.name}` }, '2026-12-23').current).toBe('JCH');
  });
  it('CH krever 3 CAC av 3 forskjellige dommere', () => {
    const two = titleSummary([e('2022-04-02', 'EX1 CAC', '9 (Åpen)', 'A'), e('2022-04-09', 'EX1 CAC', '9 (Åpen)', 'B')]);
    expect(two.current).toBeNull();
    expect(two.next?.title).toBe('CH');
    expect(two.next?.alternatives[0].remaining).toBe(1);

    const sameJudge = titleSummary([
      e('2022-04-02', 'EX1 CAC', '9', 'A'), e('2022-04-09', 'EX1 CAC', '9', 'B'), e('2022-04-10', 'EX1 CAC', '9', 'B'),
    ]);
    expect(sameJudge.next?.title).toBe('CH');
    expect(sameJudge.next?.alternatives[0].remaining).toBe(1);

    const done = titleSummary([
      e('2022-04-02', 'EX1 CAC', '9', 'A'), e('2022-04-09', 'EX1 CAC', '9', 'B'), e('2022-04-10', 'EX1 CAC', '9', 'C'),
    ]);
    expect(done.current).toBe('CH');
    expect(done.next?.title).toBe('IC');
    expect(done.next?.alternatives[0].remaining).toBe(4);
  });

  it('IC krever 4 CACIB av minst 3 dommere', () => {
    const s = titleSummary([
      e('2022-05-21', 'EX1 CACIB', '7 (CH)', 'A'), e('2022-05-22', 'EX1 CACIB', '7 (CH)', 'B'), e('2022-06-11', 'EX1 CACIB', '7 (CH)', 'A'),
    ]);
    expect(s.current).toBe('CH');
    expect(s.next?.title).toBe('IC');
    expect(s.next?.alternatives[0].remaining).toBe(1);
  });

  it('GIC: 6 i minst 2 land eller 9 i ett land', () => {
    const norway = ['A', 'B', 'C', 'A', 'B', 'C'].map((j, i) => e(`2022-0${i + 1}-01`, 'EX1 CAGCIB', '5 (IC)', j));
    const one = titleSummary(norway);
    expect(one.next?.title).toBe('GIC');
    expect(one.next?.alternatives.map((a) => a.remaining)).toEqual([1, 3]);
    expect(remainingText(one.next!)).toBe('Mangler 1 (6 utstillinger i minst 2 land) eller 3 (9 utstillinger i ett land) CAGCIB');

    const two = titleSummary([...norway.slice(0, 5), e('2022-07-01', 'EX1 CAGCIB', '5 (IC)', 'C', 'Värmlands Kattklubb, SWEDEN')]);
    expect(two.current).toBe('GIC');
    expect(two.next?.title).toBe('SC');
  });

  it('SC: 9 i minst 2 land eller 12 i ett land, minst 5 dommere', () => {
    const s = titleSummary([e('2023-09-24', 'EX1 CACS', '3 (GIC)', 'A'), e('2026-10-04', 'EX1 CACS', '', 'B')], { name: "GIC NO*NEVASKY'S UNA" });
    expect(s.current).toBe('GIC');
    expect(s.next?.title).toBe('SC');
    expect(s.next?.alternatives.map((a) => a.remaining)).toEqual([7, 10]);
    expect(s.next?.judges).toBe(2);
  });

  it('tittelen foran navnet viser hva katten har, også uten registrerte sertifikater', () => {
    const s = titleSummary([], { name: 'IC NO*ANJAS BELOVED FIONA' });
    expect(s.current).toBe('IC');
    expect(s.next?.title).toBe('GIC');
  });

  it('klassen katten stiller i viser tittelen', () => {
    const s = titleSummary([e('2022-07-30', 'EX2', '5 (IC)', 'A')]);
    expect(s.current).toBe('IC');
    expect(s.next?.title).toBe('GIC');
    expect(titleSummary([e('2022-07-30', 'EX2', '9 (Åpen)', 'A')]).current).toBeNull();
  });

  it('kastrater følger premior-stigen', () => {
    const s = titleSummary([e('2024-01-01', 'EX1 CAP', '10', 'A')]);
    expect(s.ladder).toBe('neuter');
    expect(s.next?.title).toBe('PR');
    expect(s.next?.alternatives[0].remaining).toBe(2);
  });

  it('melder fra når sertifikatene har ulike EMS-koder', () => {
    const s = titleSummary([
      { ...e('2022-04-02', 'EX1 CAC', '9', 'A'), ems: 'NEM as 21' }, { ...e('2022-04-10', 'EX1 CAC', '9', 'B'), ems: 'NEM a 21' },
    ]);
    expect(s.next?.emsCodes).toEqual(['NEM AS 21', 'NEM A 21']);
  });
});

describe('BIV og BIS', () => {
  it.each([['DVM', 'BIV'], ['DSM', 'BIS']] as const)('%s krever et resultat etter 2 år og 1 dag, ikke bare at tiden går', (title, award) => {
    const nine = Array.from({ length: 9 }, (_, i) => e(`2022-01-${10 + i}`, award, '9', 'A'));
    const progress = (last: string, today = '2026-12-23') => titleSummary([...nine, e(last, award, '9', 'B')], {}, today).merits.find(m => m.title === title)!;
    expect(progress('2024-01-10')).toMatchObject({ count: 10, done: false, remaining: 1, period: { years: 2, qualifyingDate: '2024-01-11', met: false } });
    expect(progress('2024-01-11', '2024-01-11')).toMatchObject({ count: 10, done: true, remaining: 0, period: { met: true } });
    expect(progress('2024-01-12')).toMatchObject({ done: true });
    expect(titleSummary([...nine, e('2022-01-20', award, '9', 'B')], {}, '2026-12-23').merits.find(m => m.title === title)).toMatchObject({ done: false, remaining: 1, period: { qualifyingDate: '2024-01-11', met: false } });
    expect(titleSummary([nine[0], e('2024-01-11', award, '9', 'B')], {}, '2026-12-23').merits.find(m => m.title === title)).toMatchObject({ count: 2, remaining: 8, done: false, period: { met: true } });
  });

  it.each([['DVM', 'BIV'], ['DSM', 'BIS']] as const)('%s regner kalenderår over skuddår', (title, award) => {
    const nine = Array.from({ length: 9 }, () => e('2024-02-29', award, '9', 'A'));
    const progress = (last: string) => titleSummary([...nine, e(last, award, '9', 'B')], {}, '2026-12-23').merits.find(m => m.title === title)!;
    expect(progress('2026-02-28')).toMatchObject({ done: false, period: { qualifyingDate: '2026-03-01', met: false } });
    expect(progress('2026-03-01')).toMatchObject({ done: true, period: { met: true } });
  });

  it('DVM: 10 BIV og minst 2 år og 1 dag mellom første og tiende', () => {
    const six = titleSummary(Array.from({ length: 6 }, (_, i) => e(`2022-0${i + 1}-01`, 'EX1 BIV', '9', 'A')), {}, '2022-07-01');
    expect(titleSummary([e('2022-01-01', 'EX1 BIV', '9', 'A')], {}, '2026-01-01').merits[0].earliest).toBeUndefined();
    expect(six.merits[0]).toMatchObject({ title: 'DVM', count: 6, remaining: 4, earliest: '2024-01-02' });

    const fast = titleSummary(Array.from({ length: 10 }, (_, i) => e(`2022-01-${10 + i}`, 'EX1 BIV', '9', 'A')), {}, '2022-02-01');
    expect(fast.merits[0]).toMatchObject({ remaining: 1, done: false, earliest: '2024-01-11' });

    const ok = titleSummary([
      ...Array.from({ length: 9 }, (_, i) => e(`2022-01-${10 + i}`, 'EX1 BIV', '9', 'A')), e('2024-01-11', 'EX1 BIV', '9', 'A'),
    ]);
    expect(ok.merits[0].done).toBe(true);
  });

  it('BIS som kattunge teller til JW, BIS som voksen til DSM', () => {
    const s = titleSummary([
      e('2019-06-08', 'EX1 NOM BIS', '12 (Kattunger)', 'A'), e('2019-11-02', 'EX1 BIV NOM BIS', '11 (Ungdyr)', 'B'),
      e('2022-08-27', 'EX1 CACIB BIV NOM BIS', '7 (CH)', 'C'), e('2022-07-02', 'Beste oppdrett BIS', '16 (Oppdrett)', 'D'),
    ]);
    expect(s.merits.find((m) => m.title === 'JW')).toMatchObject({ count: 2, remaining: 3 });
    expect(s.merits.find((m) => m.title === 'DSM')).toMatchObject({ count: 1, remaining: 9 });
  });

  it('tittel i navnet vises som oppnådd', () => {
    const s = titleSummary([e('2019-12-01', 'EX1 BIV', '11', 'A')], { name: 'IC NO*ANJAS BELOVED FILLIPHA JW DVM' });
    expect(s.merits[0]).toMatchObject({ title: 'DVM', done: true, awarded: true, remaining: 0 });
  });

  it('DSW teller bare BIS etter fylte 7 år', () => {
    const s = titleSummary(
      [e('2022-08-27', 'EX1 CACIB BIS', '7', 'C'), e('2026-08-27', 'EX1 CACIB BIS', '7', 'C')],
      { birthDate: '2019-02-01' }, '2026-12-20',
    );
    expect(s.merits.find((m) => m.title === 'DSW')).toMatchObject({ count: 1, remaining: 4 });
  });
});
