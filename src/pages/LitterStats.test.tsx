import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import LitterStats from './LitterStats';

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    isLoading: false,
    data: {
      cats: [{ id: 'simba', name: 'Simba' }, { id: 'nea', name: 'Nea' }],
      litters: [
        { id: 'l1', name: '1W', mother_id: 'simba', birth_date: '2026-12-01', kitten_count: 7 },
        { id: 'l2', name: '2W', mother_id: 'nea', birth_date: '2026-12-01', kitten_count: 1 },
      ],
      kittens: [
        { id: 'k1', name: 'Rød', litter_id: 'l1', complication_type: 'complications', complication_notes: 'Trengte hjelp ved fødselen.' },
        { id: 'k2', name: 'Blå', litter_id: 'l1', complication_type: 'deceased' },
        { id: 'k3', name: 'Grønn', litter_id: 'l2', complication_type: 'stillborn' },
      ],
    },
  }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('recharts', () => ({
  BarChart: () => null, Bar: () => null, XAxis: () => null, YAxis: () => null,
  Tooltip: () => null, ResponsiveContainer: () => null,
}));

describe('Komplikasjonsoversikt i Kullstatistikk', () => {
  it('viser bare valgt mors kattunger, med beskrivelse og lenker til kattunge og kull', () => {
    render(<MemoryRouter><LitterStats /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Vis komplikasjoner etter Simba' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getAllByRole('listitem')).toHaveLength(2);
    expect(dialog.queryByText('Grønn')).not.toBeInTheDocument();
    expect(dialog.getByText('Trengte hjelp ved fødselen.')).toBeInTheDocument();
    expect(dialog.getByRole('link', { name: 'Rød' })).toHaveAttribute('href', '/litters/l1/kittens?kitten=k1');
    expect(dialog.getAllByRole('link', { name: 'Kull 1W' })[0]).toHaveAttribute('href', '/litters/l1');
  });

  it('viser komplikasjoner fra alle fødte kull fra samlet oversikt', () => {
    render(<MemoryRouter><LitterStats /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Vis alle komplikasjoner' }));
    expect(within(screen.getByRole('dialog')).getAllByRole('listitem')).toHaveLength(3);
  });
});
it('viser levende antall og døde i parentes, og tar med kull der alle er døde i snittet', () => {
  render(<MemoryRouter><LitterStats /></MemoryRouter>);
  expect(screen.getByText('Kattunger', { selector: 'p' }).parentElement).toHaveTextContent('1 (2 døde)');
  expect(screen.getByText('Snitt kattunger/kull', { selector: 'p' }).parentElement).toHaveTextContent('0,5 (1,0 døde/kull)');
  expect(screen.getByRole('list', { name: 'Kull etter Nea' })).toHaveTextContent('0 kattunger (1 døde)');
});
