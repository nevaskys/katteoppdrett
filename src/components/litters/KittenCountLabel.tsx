import { kittenCounts } from '@/lib/kittenCounts';

type Props = {
  /** Totalt antall kattunger, inkludert de som er døde. */
  total: number;
  /** Antall kattunger som er døde. */
  dead: number;
  /** Ord etter tallet, for eksempel «kattunger». */
  noun?: string;
};

/**
 * Viser antall kattunger normalt, og de døde i mindre tekst og fortsatt i parentes.
 */
export function KittenCountLabel({ total, dead, noun = '' }: Props) {
  const count = kittenCounts(total, dead);
  return (
    <>
      {count.living}
      {noun ? ` ${noun}` : ''}
      {count.dead > 0 && (
        <span className="text-[0.75em] font-normal"> ({count.dead} døde)</span>
      )}
    </>
  );
}
