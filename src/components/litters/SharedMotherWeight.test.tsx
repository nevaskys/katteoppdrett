import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LitterMotherWeight } from './LitterMotherWeight';
import { Litter } from '@/types/litter';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ write: vi.fn().mockResolvedValue(undefined), remove: vi.fn().mockResolvedValue(undefined), refresh: vi.fn() }));
vi.mock('@/hooks/useCatWeightEntries', () => ({
  useCatWeightEntries: () => ({ data: [{ id: 'litter:l1:w1', entry_date: '2026-11-01', weight_kg: 4.2, notes: 'Drektighet', sourceLitterId: 'l1', sourceEntryId: 'w1' }], isLoading: false, isError: false }),
  writeCatWeight: mocks.write, deleteCatWeight: mocks.remove, useRefreshCatWeights: () => mocks.refresh,
}));
vi.mock('./MotherWeightCurve', () => ({ MotherWeightCurve: () => null }));
const litter = { id: 'l1', motherId: 'm1', matingDateFrom: '2026-09-22', birthDate: '2026-11-25' } as Litter;
beforeEach(() => { vi.clearAllMocks(); vi.spyOn(window, 'confirm').mockReturnValue(true); });
const renderLog = () => render(<MemoryRouter><QueryClientProvider client={new QueryClient()}><LitterMotherWeight litter={litter} /></QueryClientProvider></MemoryRouter>);

describe('Vekt på mor med delt kattelogg', () => {
  it('lagrer ny veiing i kg på katten uten å resave eller slette gamle veiinger', async () => {
    renderLog();
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('Dato'), { target: { value: '2026-12-19' } });
    expect(dialog.getByText('88 dager etter første parring · Kattungene er 24 dager')).toBeInTheDocument();
    fireEvent.change(dialog.getByLabelText('Vekt (gram)'), { target: { value: '4600' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Legg til' }));
    fireEvent.click(dialog.getByRole('button', { name: /^Lagre$/ }));
    await waitFor(() => expect(mocks.write).toHaveBeenCalledWith('m1', expect.objectContaining({ date: '2026-12-19', weight: '4.6' })));
    expect(mocks.write).toHaveBeenCalledTimes(1);
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('avbryter uten å endre den felles vektloggen', () => {
    renderLog();
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('sletter bare den uttrykkelig fjernede veiingen fra dens opprinnelige kull', async () => {
    renderLog();
    fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: 'Slett veiing 2026-11-01' }));
    fireEvent.click(dialog.getByRole('button', { name: /^Lagre$/ }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith('m1', expect.objectContaining({ sourceLitterId: 'l1', sourceEntryId: 'w1' })));
    expect(mocks.remove).toHaveBeenCalledTimes(1);
    expect(mocks.write).not.toHaveBeenCalled();
  });
});
it('retter en eksisterende morsveiing via dens opprinnelige oppføring', async () => {
  renderLog();
  fireEvent.click(screen.getByRole('button', { name: 'Registrer vekt på mor' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Rediger veiing 2026-11-01' }));
  fireEvent.change(dialog.getByLabelText('Vekt (gram)'), { target: { value: '4300' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Oppdater veiing' }));
  fireEvent.click(dialog.getByRole('button', { name: /^Lagre$/ }));
  await waitFor(() => expect(mocks.write).toHaveBeenCalledWith('m1', { date: '2026-11-01', weight: '4.3', notes: 'Drektighet' }, expect.objectContaining({ sourceLitterId: 'l1', sourceEntryId: 'w1' })));
  expect(mocks.write).toHaveBeenCalledTimes(1);
  expect(mocks.remove).not.toHaveBeenCalled();
});
