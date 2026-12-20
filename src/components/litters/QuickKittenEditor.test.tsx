import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuickKittenEditor } from './QuickKittenEditor';

const { saveKittens, updateLitter, data } = vi.hoisted(() => ({
  saveKittens: vi.fn().mockResolvedValue(true),
  updateLitter: vi.fn().mockResolvedValue({}),
  data: [{ id: 'saved', name: '1', gender: 'female', color: null, color_code: 'pink', birth_weight: 101 }],
}));
vi.mock('@/hooks/useKittens', () => ({
  useKittensByLitter: () => ({ data, isLoading: false, isSuccess: true }),
  useSaveKittens: () => ({ mutateAsync: saveKittens, isPending: false }),
}));
vi.mock('@/hooks/useLittersNew', () => ({ useUpdateLitterNew: () => ({ mutateAsync: updateLitter, isPending: false }) }));

afterEach(() => { cleanup(); saveKittens.mockClear(); updateLitter.mockClear(); });

describe('Kattunger: fødselsdato, antall, fødselsvekt og fargekode på ett sted', () => {
  it('antallet lager nye rader, beholder lagrede kattunger og lagrer fødselsdato, fødselsvekt og fargekode', async () => {
    render(<QuickKittenEditor litterId="L" birthDate={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Kattunger' }));
    const count = screen.getByLabelText('Antall kattunger');
    expect(count).toHaveValue(1);
    fireEvent.change(count, { target: { value: '3' } });
    fireEvent.change(count, { target: { value: '0' } });
    // The saved kitten is never removed by lowering the number.
    expect(count).toHaveValue(1);
    fireEvent.change(count, { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Fødselsdato'), { target: { value: '2026-12-18' } });
    fireEvent.change(screen.getByLabelText('Fødselsvekt for kattunge 2'), { target: { value: '98' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lagre' }));
    await waitFor(() => expect(updateLitter).toHaveBeenCalledWith({ id: 'L', birthDate: '2026-12-18' }));
    const sent = saveKittens.mock.calls[0][0];
    expect(sent.syncCount).toBe(true);
    expect(sent.kittens).toHaveLength(2);
    expect(sent.kittens[0]).toMatchObject({ id: 'saved', colorCode: 'pink', birthWeight: 101 });
    expect(sent.kittens[1]).toMatchObject({ id: undefined, birthWeight: 98, colorCode: null });
  });
});
