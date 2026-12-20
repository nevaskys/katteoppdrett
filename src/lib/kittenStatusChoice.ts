import { KITTEN_STATUSES, KITTEN_STATUS_CLASS, KITTEN_STATUS_LABEL, kittenStatus } from './kittenStatus';

export const KITTEN_STATUS_CHOICES = [...KITTEN_STATUSES, 'deceased', 'stillborn', 'complications'] as const;
export type KittenStatusChoice = typeof KITTEN_STATUS_CHOICES[number];
export const CHOICE_LABEL = { ...KITTEN_STATUS_LABEL, deceased: 'Død', stillborn: 'Dødfødt', complications: 'Komplikasjoner' };
export const CHOICE_CLASS = { ...KITTEN_STATUS_CLASS,
  deceased: 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-300',
  stillborn: 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-300',
  complications: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300' };

export function statusChoice(kitten: { status: string | null; complication_type?: string | null }): KittenStatusChoice {
  if (kitten.complication_type === 'died') return 'deceased';
  if (['deceased', 'stillborn', 'complications'].includes(kitten.complication_type ?? '')) return kitten.complication_type as KittenStatusChoice;
  return kittenStatus(kitten.status);
}

/** Death remains a complication so every existing count and weighing path sees it. */
export function statusChoicePayload(choice: KittenStatusChoice, previousStatus: string | null) {
  const complication = choice === 'deceased' || choice === 'stillborn' || choice === 'complications';
  return {
    status: complication ? kittenStatus(previousStatus) : kittenStatus(choice),
    complicationType: complication ? choice : null,
  };
}