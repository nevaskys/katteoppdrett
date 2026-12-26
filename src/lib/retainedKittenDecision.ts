export interface RetentionCat {
  id: string; name: string; date_of_birth: string | null; gender: string;
  color: string | null; ems_code: string | null; registration_number: string | null; updated_at: string;
}
export interface RetentionSource { name: string; birthDate: string | null; gender: string | null; color: string | null; emsCode: string | null }
export type RetentionChoice = { action: 'new' } | { action: 'link'; catId: string; updatedAt: string; useKitten: Record<string, boolean> };
export class RetentionCancelled extends Error { constructor() { super('Sammenkobling avbrutt. Ingen katt er opprettet.'); } }
interface Request { source: RetentionSource; cats: RetentionCat[]; resolve: (v: RetentionChoice) => void; reject: (e: Error) => void }
const requests: Request[] = [];
const listeners = new Set<() => void>();
export const subscribeRetention = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const currentRetention = () => requests[0] ?? null;
const notify = () => listeners.forEach(fn => fn());
export function askRetention(source: RetentionSource, cats: RetentionCat[]): Promise<RetentionChoice> {
  return new Promise((resolve, reject) => { requests.push({ source, cats, resolve, reject }); notify(); });
}
export function finishRetention(choice: RetentionChoice | null) {
  const request = requests.shift();
  if (request) { if (choice) request.resolve(choice); else request.reject(new RetentionCancelled()); }
  notify();
}