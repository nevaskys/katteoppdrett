/** The statuses a kitten can have, in the order they are offered. */
export const KITTEN_STATUSES = ['available', 'observing', 'reserved', 'sold', 'sold_breeding', 'delivered', 'keeping'] as const;
export type KittenStatus = (typeof KITTEN_STATUSES)[number];

export const KITTEN_STATUS_LABEL: Record<KittenStatus, string> = {
  available: 'Ledig',
  observing: 'Under observasjon',
  reserved: 'Reservert',
  sold: 'Solgt',
  sold_breeding: 'Solgt avl',
  delivered: 'Levert',
  keeping: 'Beholder selv',
};

/** Badge colours per status. */
export const KITTEN_STATUS_CLASS: Record<KittenStatus, string> = {
  available: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  observing: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  reserved: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  sold: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  sold_breeding: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
  delivered: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
  keeping: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
};

/** Unknown or missing values count as available. */
export function kittenStatus(value: string | null | undefined): KittenStatus {
  return (KITTEN_STATUSES as readonly string[]).includes(value ?? '') ? (value as KittenStatus) : 'available';
}

/** Keeping a kitten adds it to the owner's cats, which needs a name and a sex. */
export function canKeepKitten(name: string | null | undefined, gender: string | null | undefined): boolean {
  return !!name?.trim() && (gender === 'male' || gender === 'female');
}
