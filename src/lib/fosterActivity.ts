/** Wording and links for the "Nytt fra fôrvert" notice on the overview. */
export interface FosterActivity {
  id: string;
  actor_id: string;
  what: string;
  action: string;
  cat_id: string | null;
  litter_id: string | null;
  kitten_id: string | null;
  title: string | null;
  litter_name: string | null;
  created_at: string;
}

/** What the foster home did, without the name in front: "registrerte vekt på Rød (kull 3A)". */
export function activityText(a: Pick<FosterActivity, 'what' | 'action' | 'title' | 'litter_name'>): string {
  const added = a.action === 'added';
  const kitten = a.title || 'en kattunge';
  const inLitter = a.litter_name ? ` (kull ${a.litter_name})` : '';
  const name = a.title || '';
  switch (a.what) {
    case 'kitten': return added ? `la til en kattunge${inLitter}` : `endret opplysninger om ${kitten}${inLitter}`;
    case 'kitten_weight': return `registrerte vekt på ${kitten}${inLitter}`;
    case 'kitten_photo': return `la inn eller endret bilder av ${kitten}${inLitter}`;
    case 'kitten_status': return `endret status på ${kitten}${inLitter}`;
    case 'kitten_note': return `${added ? 'la inn et notat på' : 'endret et notat på'} ${kitten}${inLitter}`;
    case 'litter': return `${added ? 'la til kullet' : 'endret kullet'} ${name}`.trim();
    case 'mother_weight': return `registrerte vekt på mor i kull ${name}`.trim();
    case 'birth_log': return `oppdaterte fødselsloggen for kull ${name}`.trim();
    case 'judging_result': return `${added ? 'la til et utstillingsresultat for' : 'endret et utstillingsresultat for'} ${name}`.trim();
    case 'cat_weight': return `${added ? 'registrerte vekt eller notat på' : 'endret en vektregistrering på'} ${name}`.trim();
    case 'cat_behaviour': return `${added ? 'la inn løpetid eller adferd på' : 'endret løpetid eller adferd på'} ${name}`.trim();
    default: return `la inn eller endret noe${inLitter}`;
  }
}

/** Where the breeder goes to see it. */
export function activityLink(a: Pick<FosterActivity, 'what' | 'cat_id' | 'litter_id' | 'kitten_id'>): string {
  if (a.kitten_id && a.litter_id) return `/litters/${a.litter_id}/kittens?kitten=${a.kitten_id}`;
  if (a.what === 'birth_log' && a.litter_id) return `/litters/${a.litter_id}/birth`;
  if (a.litter_id) return `/litters/${a.litter_id}`;
  if (a.cat_id) return `/cats/${a.cat_id}`;
  return '/litters';
}
