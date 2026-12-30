import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CatHealthRecords } from './CatHealthRecords';

const records = vi.hoisted(() => [
  { id: 'vaccine-new', kind: 'vaccination', record_date: '2026-12-01', title: 'Nobivac Tricat Trio', result: null, hd_left: null, hd_right: null, notes: null, files: [], chip_number: null, passport_number: null, remind_date: null },
  { id: 'vaccine-old', kind: 'vaccination', record_date: '2025-12-01', title: 'Nobivac Ducat', result: null, hd_left: null, hd_right: null, notes: null, files: [], chip_number: null, passport_number: null, remind_date: null },
  { id: 'vet-1', kind: 'veterinary', record_date: '2026-11-20', title: 'Kontroll hos veterinær', result: 'Veterinærens oppsummering', hd_left: null, hd_right: null, notes: 'Eget notat', files: [], chip_number: null, passport_number: null, remind_date: null },
]);

vi.mock('@/hooks/useCatHealth', () => ({
  useCatHealthRecords: () => ({ data: records, isLoading: false, isError: false, refetch: vi.fn() }),
  useCatHealthFileUrls: () => ({ data: {} }),
  useSaveCatHealthRecord: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteCatHealthRecord: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('CatHealthRecords', () => {
  it('viser bare siste vaksine før listen utvides', () => {
    render(<CatHealthRecords catId="cat-1" />);
    expect(screen.getByText('Nobivac Tricat Trio')).toBeInTheDocument();
    expect(screen.queryByText('Nobivac Ducat')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Vis alle vaksiner (2)' }));
    expect(screen.getByText('Nobivac Ducat')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Vis bare siste vaksine' }));
    expect(screen.queryByText('Nobivac Ducat')).not.toBeInTheDocument();
  });

  it('viser epikrise og notat først etter trykk på knappen', () => {
    render(<CatHealthRecords catId="cat-1" />);
    expect(screen.getByText('Veterinærens oppsummering')).not.toBeVisible();
    expect(screen.getByText('Eget notat')).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Vis epikrise' }));
    expect(screen.getByText('Veterinærens oppsummering')).toBeVisible();
    expect(screen.getByText('Eget notat')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Skjul epikrise' }));
    expect(screen.getByText('Veterinærens oppsummering')).not.toBeVisible();
  });
});
