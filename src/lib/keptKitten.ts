import { toast } from 'sonner';

/**
 * Message after saving one kitten. `catId` is undefined when the kitten was not marked as kept;
 * it is only said to be under Mine katter when its cat was actually found there.
 */
export function announceKittenSave(catId: string | null | undefined, savedMessage: string, isFoster: boolean) {
  if (catId === undefined) toast.success(savedMessage);
  else if (catId) toast.success('Kattungen er lagret og ligger under Mine katter');
  else if (isFoster) toast.warning('Status er lagret. Bare oppdretteren kan legge kattungen til under Mine katter.');
  else toast.warning('Status er lagret, men vi kunne ikke bekrefte at kattungen ligger under Mine katter. Sjekk der, eller velg «Beholder selv» i statusmenyen og lagre på nytt.');
}
