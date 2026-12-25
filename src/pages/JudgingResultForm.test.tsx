import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import JudgingResultForm from './JudgingResultForm';

const state = vi.hoisted(() => ({
  invoke: vi.fn(),
  addResult: vi.fn(),
  addCat: vi.fn(),
  updateResult: vi.fn(),
  existing: undefined as Record<string, unknown> | undefined,
  loading: false,
  foster: false,
}));

vi.mock('@/hooks/useFosterAccess', () => ({ useFosterAccess: () => ({ isFoster: state.foster, isLoading: false, userId: 'viewer' }) }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: state.invoke } },
}));
vi.mock('@/hooks/useCats', () => ({
  useCats: () => ({ data: [{ id: 'original', name: 'NO*NevaSky’s Venus' }], isLoading: false }),
  useAddCat: () => ({ mutateAsync: state.addCat }),
}));
vi.mock('@/hooks/useJudgingResults', () => ({
  useJudges: () => ({ data: [{ id: 'judge-1', name: 'Moroni Sara' }], isLoading: false }),
  useShows: () => ({ data: [{ id: 'show-1', name: 'HAN', date: '2026-11-07' }], isLoading: false }),
  useAddJudge: () => ({ mutateAsync: vi.fn() }),
  useAddShow: () => ({ mutateAsync: vi.fn() }),
  useAddJudgingResult: () => ({ mutateAsync: state.addResult, isPending: false }),
  useUpdateJudgingResult: () => ({ mutateAsync: state.updateResult, isPending: false }),
  useJudgingResult: () => ({ data: state.existing, isLoading: state.loading }),
}));
vi.mock('sonner', () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  state.existing = undefined; state.loading = false; state.foster = false;
  state.updateResult.mockResolvedValue(undefined);
  state.addResult.mockResolvedValue(undefined);
  state.addCat.mockRejectedValue(new Error('Katten skulle være gjenkjent'));
  state.invoke.mockImplementation(async (name: string) => {
    if (name === 'parse-diploma') {
      return {
        data: {
          success: true,
          data: {
            catName: "KCH NO*NevaSky's Venus",
            judgeName: 'Moroni Sara',
            showName: 'HAN',
            showDate: '2026-11-07',
          },
        },
      };
    }
    return {
      data: {
        success: true,
        data: { ocrText: 'Vurdering fra baksiden', structuredResult: { head: 'Fin hodeform' } },
      },
    };
  });
});

it('uses the cat from the front for the back side without asking again', async () => {
  const view = render(<MemoryRouter><JudgingResultForm /></MemoryRouter>);
  const image = new File(['bilde'], 'dommerseddel.jpg', { type: 'image/jpeg' });
  const inputs = view.container.querySelectorAll('input[type="file"]');

  fireEvent.change(inputs[0], { target: { files: [image] } });
  await screen.findByText('Hentet fra fremsiden. Dommerseddelen bruker samme katt.');
  expect(screen.getByText('NO*NevaSky’s Venus')).toBeInTheDocument();
  expect(screen.queryByText('Velg katt')).not.toBeInTheDocument();
  expect(state.addCat).not.toHaveBeenCalled();

  fireEvent.change(inputs[2], { target: { files: [image] } });
  await waitFor(() => expect(screen.getByPlaceholderText('Tekst fra dommerseddelen...')).toHaveValue('Vurdering fra baksiden'));
  expect(screen.queryByText('Velg katt')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Lagre' }));
  await waitFor(() => expect(state.addResult).toHaveBeenCalled());
  expect(state.addResult).toHaveBeenCalledWith(expect.objectContaining({ catId: 'original' }));
});


it('loads a shared result once and keeps unsaved edits across a refetch', async () => {
  state.foster = true;
  state.loading = true;
  const tree = () => <MemoryRouter initialEntries={['/judging-results/result/edit']}><Routes><Route path="/judging-results/:id/edit" element={<JudgingResultForm />} /></Routes></MemoryRouter>;
  const view = render(tree());
  state.loading = false;
  state.existing = { id: 'result', catId: 'original', date: '2026-12-20', result: 'CAC', notes: 'Lagret notat', images: [], sharedAccess: true, structuredResult: { head: 'Lagret vurdering' } };
  view.rerender(tree());
  const resultInput = await screen.findByPlaceholderText('F.eks. EX 1, NOM, BIS, BIV, CAC...');
  expect(resultInput).toHaveValue('CAC');
  expect(screen.getByPlaceholderText('Egne notater...')).toHaveValue('Lagret notat');
  fireEvent.change(resultInput, { target: { value: 'CACJ' } });
  state.existing = { ...state.existing, result: 'CAC' };
  view.rerender(tree());
  expect(resultInput).toHaveValue('CACJ');
  fireEvent.click(screen.getByRole('button', { name: /^Oppdater$/ }));
  await waitFor(() => expect(state.updateResult).toHaveBeenCalledWith(expect.objectContaining({ id: 'result', catId: 'original', result: 'CACJ', notes: 'Lagret notat', structuredResult: { head: 'Lagret vurdering' } })));
});
