import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LitterForm from './LitterForm';

const state = vi.hoisted(() => ({
  litter: { data: undefined as Record<string, unknown> | undefined, isLoading: true, isError: false, refetch: vi.fn() },
  kittens: { data: [] as Record<string, unknown>[], isLoading: true, isError: false, refetch: vi.fn() },
  update: vi.fn(),
  create: vi.fn(),
  saveKittens: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/hooks/useCats', () => ({
  useCats: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
  useCat: () => ({ data: null }),
}));
vi.mock('@/hooks/useLittersNew', () => ({
  useLitterById: () => state.litter,
  useCreateLitter: () => ({ mutate: state.create, isPending: false }),
  useUpdateLitterNew: () => ({ mutate: state.update, isPending: false }),
}));
vi.mock('@/hooks/useKittens', () => ({
  useKittensByLitter: () => state.kittens,
  useSaveKittens: () => ({ mutateAsync: state.saveKittens }),
}));
vi.mock('@/components/litters/ParentImages', () => ({ ParentImages: () => null }));
vi.mock('@/components/litters/ReceiptsButton', () => ({ ReceiptsButton: () => null }));
vi.mock('@/components/litters/KittenEditor', () => ({ KittenEditor: () => null }));
vi.mock('@/components/litters/PregnancyCalendar', () => ({ PregnancyCalendar: () => null }));
vi.mock('@/components/litters/MotherWeightLog', () => ({ MotherWeightLog: () => null }));
vi.mock('@/components/litters/PregnancyNotesLog', () => ({ PregnancyNotesLog: () => null }));

const litter = {
  id: 'litter-1', name: '3A?', status: 'active', motherId: 'mother-1', fatherId: 'father-1',
  matingDateFrom: '2026-09-22', expectedDate: '2026-11-26', birthDate: '2026-11-25',
  notes: 'Eksisterende fødselsnotater', buyersInfo: 'Eksisterende kjøperliste',
  kittenCount: 5, inbreedingCoefficient: 0, nrrRegistered: true,
  motherWeightLog: [{ id: 'weight-1', date: '2026-09-22', weight: 4200 }],
  pregnancyNotesLog: [{ id: 'note-1', date: '2026-09-22', note: 'Observasjon' }],
  images: ['receipt.jpg'],
};

function editor() {
  return <MemoryRouter initialEntries={['/litters/litter-1/edit']}><Routes><Route path="/litters/:id/edit" element={<LitterForm />} /></Routes></MemoryRouter>;
}

beforeEach(() => {
  vi.clearAllMocks();
  state.litter = { data: { ...litter }, isLoading: false, isError: false, refetch: vi.fn() };
  state.kittens = { data: [], isLoading: false, isError: false, refetch: vi.fn() };
});

it('preserves saved information when litter data arrives before the kittens', async () => {
  state.kittens.isLoading = true;
  const view = render(editor());
  state.kittens.isLoading = false;
  view.rerender(editor());
  fireEvent.submit(screen.getByRole('textbox', { name: 'Navn på kull *' }).closest('form') as HTMLFormElement);
  await waitFor(() => expect(state.update).toHaveBeenCalled());
  expect(state.update.mock.calls[0][0]).toMatchObject({
    id: 'litter-1', name: '3A?', status: 'active', motherId: 'mother-1', fatherId: 'father-1',
    matingDateFrom: '2026-09-22', expectedDate: '2026-11-26', birthDate: '2026-11-25',
    notes: 'Eksisterende fødselsnotater', buyersInfo: 'Eksisterende kjøperliste',
    kittenCount: 5, inbreedingCoefficient: 0, nrrRegistered: true,
    motherWeightLog: litter.motherWeightLog, pregnancyNotesLog: litter.pregnancyNotesLog, images: ['receipt.jpg'],
  });
  expect(state.create).not.toHaveBeenCalled();
});

it('keeps unsaved edits when existing litter data refreshes', async () => {
  const view = render(editor());
  const name = screen.getByRole('textbox', { name: 'Navn på kull *' });
  fireEvent.change(name, { target: { value: 'Endret kullnavn?' } });
  state.litter.data = { ...litter };
  view.rerender(editor());
  fireEvent.submit(name.closest('form') as HTMLFormElement);
  await waitFor(() => expect(state.update).toHaveBeenCalled());
  expect(state.update.mock.calls[0][0].name).toBe('Endret kullnavn?');
});

it('saves a litter with an external father without sending an empty parent ID', async () => {
  state.litter.data = { ...litter, fatherId: null, externalFatherName: 'Ekstern hannkatt' };
  render(editor());
  fireEvent.submit(screen.getByRole('textbox', { name: 'Navn på kull *' }).closest('form') as HTMLFormElement);
  await waitFor(() => expect(state.update).toHaveBeenCalled());
  expect(state.update.mock.calls[0][0]).toMatchObject({ fatherId: null, externalFatherName: 'Ekstern hannkatt' });
});

it('does not create or overwrite a litter when its saved information cannot load', () => {
  state.litter.data = undefined;
  state.litter.isError = true;
  const view = render(editor());
  const form = view.container.querySelector('form');
  if (form) fireEvent.submit(form);
  expect(state.update).not.toHaveBeenCalled();
  expect(state.create).not.toHaveBeenCalled();
  expect(form).toBeNull();
});