import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Litter } from '@/types/litter';
import { LitterWeightOverview } from './LitterWeightOverview';

const kittens = vi.hoisted(() => [
  { id: 'a', name: 'A', birth_weight: null, weight_log: [{ date: '2026-12-20', weight: 100 }, { date: '2026-12-21', weight: 110 }] },
  { id: 'b', name: 'B', birth_weight: null, weight_log: [{ date: '2026-12-20', weight: 200 }, { date: '2026-12-22', weight: 220 }] },
]);

vi.mock('@/hooks/useKittens', () => ({ useKittensByLitter: () => ({ data: kittens, isLoading: false }) }));
vi.mock('@/hooks/useWeightSettings', () => ({ useWeightContexts: () => ({ data: {} }) }));
vi.mock('@/lib/kittenColor', () => ({ kittenColors: () => ['#111111', '#222222'] }));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <>{children}</>,
  LineChart: ({ data, children }: { data: Array<Record<string, string | number | null>>; children: ReactNode }) => (
    <div data-testid="line-chart" data-dates={data.map((row) => row.date).join(',')} data-averages={JSON.stringify(data.map((row) => row.average))}>{children}</div>
  ),
  Line: ({ dataKey, name }: { dataKey: string; name?: string }) => <div data-testid={`line-${dataKey}`}>{name}</div>,
  CartesianGrid: () => null,
  Legend: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
}));

describe('LitterWeightOverview', () => {
  it('regner kullgjennomsnitt og datoer kun fra kattungene som er valgt', () => {
    const litter = { id: 'litter-1', status: 'active', birthDate: null } as unknown as Litter;
    render(<LitterWeightOverview litter={litter} />);
    const chart = screen.getByTestId('line-chart');
    expect(chart).toHaveAttribute('data-averages', '[150,110,220]');
    expect(chart).toHaveAttribute('data-dates', '2026-12-20,2026-12-21,2026-12-22');

    fireEvent.click(screen.getByRole('checkbox', { name: 'B' }));

    expect(chart).toHaveAttribute('data-averages', '[100,110]');
    expect(chart).toHaveAttribute('data-dates', '2026-12-20,2026-12-21');
    expect(screen.queryByTestId('line-b')).not.toBeInTheDocument();
  });
});
