import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KittenData, KittenEditor } from './KittenEditor';
import { MemoryRouter } from 'react-router-dom';

function NewKittens({ saved }: { saved: (rows: KittenData[]) => void }) {
  const [rows, setRows] = useState<KittenData[]>([]);
  return <><KittenEditor kittens={rows} onChange={setRows} suggestedCount={2} quickNotes /><button onClick={() => saved(rows)}>Lagre test</button></>;
}
describe('Enkel merking i nytt kull', () => {
  it('lager antallet kattunger og lar merking, beskrivelse og notat lagres uten å åpne kattungen', async () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
    const saved = vi.fn();
    render(<MemoryRouter><NewKittens saved={saved} /></MemoryRouter>);
    const pickers = screen.getAllByRole('combobox', { name: 'Komplikasjon / død' });
    expect(pickers).toHaveLength(2);
    fireEvent.keyDown(pickers[0], { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: /^Dødfødt$/ }));
    fireEvent.change(screen.getByLabelText('Beskriv komplikasjonen'), { target: { value: 'Født uten livstegn' } });
    fireEvent.change(screen.getByLabelText('Notat om kattunge 1'), { target: { value: 'Notat ved fødsel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lagre test' }));
    expect(saved.mock.calls[0][0][0]).toMatchObject({ complicationType: 'stillborn', complicationNotes: 'Født uten livstegn', notes: 'Notat ved fødsel' });
    expect(saved.mock.calls[0][0][1]).toMatchObject({ notes: '' });
  });
});