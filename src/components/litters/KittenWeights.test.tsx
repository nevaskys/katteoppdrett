import { fireEvent, render as renderWithTestingLibrary, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
const render = (ui: ReactNode) => renderWithTestingLibrary(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
import { KittenWeightEditor } from './KittenWeightEditor';
import { KittenWeightTracker } from './KittenWeightTracker';

const { mutate, data } = vi.hoisted(() => ({
  mutate: vi.fn(),
  data: [
    { id: 'one', name: '1', complication_type: null, weight_log: [] as { date: string; weight: number; weights?: number[]; time?: string; readings?: { weight: number; time?: string }[] }[] },
    { id: 'two', name: '2', complication_type: 'complications', weight_log: [] },
    { id: 'dead', name: '3', complication_type: 'deceased', weight_log: [{ date: '2026-12-19', weight: 110 }] },
    { id: 'stillborn', name: '4', complication_type: 'stillborn', weight_log: [] },
    { id: 'legacy', name: '5', complication_type: 'died', weight_log: [] },
  ],
}));
vi.mock('@/hooks/useKittens', () => ({ useKittensByLitter: () => ({ data, isLoading: false }) }));
vi.mock('@/hooks/useKittenWeights', () => ({ useUpdateKittenWeights: () => ({ mutate, isPending: false }) }));
// What a form's change does to the kitten's newest saved log
const saved = (call: number, index = 0) => {
  const update = mutate.mock.calls[call][0][index];
  return update.change(data.find(k => k.id === update.kittenId)!.weight_log);
};
vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });

afterEach(() => { cleanup(); mutate.mockClear(); data[0].weight_log = []; vi.useRealTimers(); });

describe('Vektregistrering uten døde kattunger', () => {
  it('retter siste veiing i tabellen uten å miste tidligere veiinger', () => {
    data[0].weight_log = [{ date: '2026-12-25', weight: 130, weights: [120, 130], time: '18:45', readings: [{ weight: 120, time: '08:30' }, { weight: 130, time: '18:45' }] }];
    render(<KittenWeightTracker litterId="3B" birthDate="2026-12-01" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Tabell' }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByRole('spinbutton', { name: /Vekt for 1 25.12.2026/ }), { target: { value: '131' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre alle$/ }));
    expect(saved(0)[0].readings).toEqual([{ weight: 120, time: '08:30' }, { weight: 131, time: '18:45' }]);
  });
  it('retter en siste veiing uten tid og bevarer alle andre i tabellen', () => {
    data[0].weight_log = [{ date: '2026-12-25', weight: 130, weights: [120, 130] }];
    render(<KittenWeightTracker litterId="3B" birthDate="2026-12-01" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Tabell' }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByRole('spinbutton', { name: /Vekt for 1 25.12.2026/ }), { target: { value: '131' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre alle$/ }));
    expect(saved(0)[0].readings).toEqual([{ weight: 120 }, { weight: 131 }]);
  });
  it('registrerer bare de to levende, også når en har komplikasjoner, og beholder død kattunges historikk', () => {
    render(<KittenWeightEditor litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt' }));
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '120' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 2' }), { target: { value: '125' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre$/ }));
    expect(mutate.mock.calls[0][0].map((u: { kittenId: string }) => u.kittenId)).toEqual(['one', 'two']);
    expect(saved(0)[0]).not.toHaveProperty('time');
    expect(data[2].weight_log).toEqual([{ date: '2026-12-19', weight: 110 }]);
  });

  it('beholder en veiing registrert etter at skjemaet ble åpnet', () => {
    data[0].weight_log = [{ date: '2026-12-25', weight: 120, time: '08:30' }];
    render(<KittenWeightTracker litterId="3B" birthDate="2026-12-01" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Tabell' }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByRole('spinbutton', { name: /Vekt for 1 25.12.2026/ }), { target: { value: '121' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre alle$/ }));
    const meanwhile = [{ date: '2026-12-25', weight: 130, readings: [{ weight: 120, time: '08:30' }, { weight: 130, time: '12:00' }] }];
    expect(mutate.mock.calls[0][0][0].change(meanwhile)[0].readings).toEqual([{ weight: 121, time: '08:30' }, { weight: 130, time: '12:00' }]);
  });

  it('lagrer et valgfritt klokkeslett sammen med vektene', () => {
    render(<KittenWeightEditor litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt' }));
    fireEvent.change(screen.getByLabelText('Klokkeslett (valgfritt)'), { target: { value: '08:30' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '120' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 2' }), { target: { value: '125' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre$/ }));
    expect([saved(0, 0)[0].time, saved(0, 1)[0].time]).toEqual(['08:30', '08:30']);
  });

  it('beholder både samme dags og andre dagers veiinger i hurtigskjemaet', () => {
    data[0].weight_log = [
      { date: '2026-12-22', weight: 101, weights: [100, 101], time: '07:00' },
      { date: '2026-12-23', weight: 110, weights: [108, 110], time: '07:15' },
    ];
    render(<KittenWeightEditor litterId="3B" birthDate="2026-12-22" />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt' }));
    fireEvent.change(screen.getByLabelText('Klokkeslett (valgfritt)'), { target: { value: '08:30' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre$/ }));
    expect(saved(0)).toEqual([
      { date: '2026-12-22', weight: 123, time: '08:30', weights: [100, 101, 123], readings: [{ weight: 100 }, { weight: 101, time: '07:00' }, { weight: 123, time: '08:30' }] },
      { date: '2026-12-23', weight: 110, weights: [108, 110], time: '07:15' },
    ]);
  });

  it('utelater døde fra tabellen og den daglige registreringen og sender ingen oppdatering for dem', () => {
    render(<KittenWeightTracker litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Tabell' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('button', { name: 'Legg til første dag' }));
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    fireEvent.change(screen.getAllByRole('spinbutton')[0], { target: { value: '130' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre alle$/ }));
    expect(mutate.mock.calls[0][0].map((u: { kittenId: string }) => u.kittenId)).toEqual(['one', 'two']);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Registrer$/ }), { button: 0, ctrlKey: false });
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /Lagre vekter for/ }));
    expect(mutate.mock.calls[1][0].map((u: { kittenId: string }) => u.kittenId)).toEqual(['one', 'two']);
    expect(data[2].weight_log).toEqual([{ date: '2026-12-19', weight: 110 }]);
  });

  it('beholder både samme dags og andre dagers veiinger i registreringsfanen', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
    data[0].weight_log = [
      { date: '2026-12-22', weight: 101, weights: [100, 101], time: '07:00' },
      { date: '2026-12-23', weight: 110, weights: [108, 110], time: '07:15' },
    ];
    render(<KittenWeightTracker litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Registrer$/ }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByLabelText('Klokkeslett (valgfritt)'), { target: { value: '18:45' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '124' } });
    fireEvent.click(screen.getByRole('button', { name: /Lagre vekter for/ }));
    expect(saved(0)).toEqual([
      { date: '2026-12-22', weight: 124, time: '18:45', weights: [100, 101, 124], readings: [{ weight: 100 }, { weight: 101, time: '07:00' }, { weight: 124, time: '18:45' }] },
      { date: '2026-12-23', weight: 110, weights: [108, 110], time: '07:15' },
    ]);
  });

  it('lagrer klokkeslett også fra registreringsfanen i vektutviklingen', () => {
    render(<KittenWeightTracker litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: /^Vektutvikling$/ }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Registrer$/ }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByLabelText('Klokkeslett (valgfritt)'), { target: { value: '18:45' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '135' } });
    fireEvent.click(screen.getByRole('button', { name: /Lagre vekter for/ }));
    expect(saved(0)[0].time).toBe('18:45');
  });
});