import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LitterMotherWeight } from './LitterMotherWeight';
import { Litter } from '@/types/litter';

const { mutate } = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('@/hooks/useLittersNew', () => ({ useUpdateLitterNew: () => ({ mutate, isPending: false }) }));
const existing = { id: 'w1', date: '2026-10-01', weight: 4200, notes: 'Før fødsel' };
const litter = { id: 'l1', motherWeightLog: [existing] } as Litter;

beforeEach(() => mutate.mockClear());
describe('Vekt på mor fra kullsiden', () => {
  it('viser dagtelling for siste veiing og valgt dato fra første parring og fødsel', () => {
    render(<MemoryRouter><LitterMotherWeight litter={{ ...litter, matingDateFrom: '2026-09-01', matingDate: '2026-09-03', birthDate: '2026-09-25' }} /></MemoryRouter>);
    expect(screen.getByText('30 dager etter første parring · Kattungene er 6 dager')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('Dato'), { target: { value: '2026-10-02' } });
    expect(dialog.getByText('31 dager etter første parring · Kattungene er 7 dager')).toBeInTheDocument();
    expect(dialog.getByText('30 dager etter første parring · Kattungene er 6 dager')).toBeInTheDocument();
  });
  it('bevarer drektighetsveiingen når en ny veiing i dieperioden lagres, uten andre kullfelt', () => {
    render(<MemoryRouter><LitterMotherWeight litter={litter} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('Dato'), { target: { value: '2026-12-19' } });
    fireEvent.change(dialog.getByLabelText('Vekt (gram)'), { target: { value: '4600' } });
    fireEvent.change(dialog.getByLabelText('Notater'), { target: { value: 'Dieperioden' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Legg til' }));
    fireEvent.click(dialog.getByRole('button', { name: /^Lagre$/ }));
    expect(mutate.mock.calls[0][0]).toEqual({ id: 'l1', motherWeightLog: [existing, { id: expect.any(String), date: '2026-12-19', weight: 4600, notes: 'Dieperioden' }] });
  });
  it('lagrer ikke veiinger når oppdretteren avbryter', () => {
    render(<MemoryRouter><LitterMotherWeight litter={litter} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
    expect(mutate).not.toHaveBeenCalled();
  });
});

it('retter en eksisterende veiing uten å legge til en ny eller endre andre registreringer', () => {
  render(<MemoryRouter><LitterMotherWeight litter={litter} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Rediger veiing 2026-10-01' }));
  fireEvent.change(dialog.getByLabelText('Vekt (gram)'), { target: { value: '4250' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Oppdater veiing' }));
  fireEvent.click(dialog.getByRole('button', { name: /^Lagre$/ }));
  expect(mutate.mock.calls[0][0]).toEqual({ id: 'l1', motherWeightLog: [{ ...existing, weight: 4250 }] });
});
