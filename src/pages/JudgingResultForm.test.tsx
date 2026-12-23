import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JudgingResultForm from './JudgingResultForm';

const state = vi.hoisted(() => ({
  invoke: vi.fn(),
  addResult: vi.fn(),
  addCat: vi.fn(),
}));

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
  useUpdateJudgingResult: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useJudgingResult: () => ({ data: undefined, isLoading: false }),
}));
vi.mock('sonner', () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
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
