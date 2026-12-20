import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KittenWeightEditor } from './KittenWeightEditor';
import { KittenWeightTracker } from './KittenWeightTracker';

const { mutate, data } = vi.hoisted(() => ({
  mutate: vi.fn(),
  data: [
    { id: 'one', name: '1', complication_type: null, weight_log: [] },
    { id: 'two', name: '2', complication_type: 'complications', weight_log: [] },
    { id: 'dead', name: '3', complication_type: 'deceased', weight_log: [{ date: '2026-12-19', weight: 110 }] },
    { id: 'stillborn', name: '4', complication_type: 'stillborn', weight_log: [] },
    { id: 'legacy', name: '5', complication_type: 'died', weight_log: [] },
  ],
}));
vi.mock('@/hooks/useKittens', () => ({ useKittensByLitter: () => ({ data, isLoading: false }) }));
vi.mock('@/hooks/useKittenWeights', () => ({ useUpdateKittenWeights: () => ({ mutate, isPending: false }) }));

afterEach(() => { cleanup(); mutate.mockClear(); });

describe('Vektregistrering uten døde kattunger', () => {
  it('registrerer bare de to levende, også når en har komplikasjoner, og beholder død kattunges historikk', () => {
    render(<KittenWeightEditor litterId="3B" />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt' }));
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 1' }), { target: { value: '120' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Vekt for 2' }), { target: { value: '125' } });
    fireEvent.click(screen.getByRole('button', { name: /^Lagre$/ }));
    expect(mutate.mock.calls[0][0].map((u: { kittenId: string }) => u.kittenId)).toEqual(['one', 'two']);
    expect(data[2].weight_log).toEqual([{ date: '2026-12-19', weight: 110 }]);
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
});