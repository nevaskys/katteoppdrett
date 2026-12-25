import { useState } from 'react';
import { format } from 'date-fns';
import { Share2, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FosterShare, useFosterShares, useInviteFoster, useRevokeFoster } from '@/hooks/useFoster';

/** On a female cat's page: share her and her litters with a foster home, or take the access back. */
export function FosterSharing({ catId, catName }: { catId: string; catName: string }) {
  const { data: all = [], isLoading, isError, refetch } = useFosterShares();
  const shares = all.filter((s) => s.cat_id === catId);
  const invite = useInviteFoster();
  const revoke = useRevokeFoster();
  const [form, setForm] = useState<{ name: string; email: string } | null>(null);
  const [removing, setRemoving] = useState<FosterShare | null>(null);

  return (
    <section className="stat-card" aria-label="Deling med fôrvert">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Deling med fôrvert</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setForm({ name: '', email: '' })}>
          <Share2 className="mr-2 h-4 w-4" />Del med fôrvert
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Fôrverten får tilgang til {catName} og kullene hennes. Fôrverten kan legge inn og endre, men ikke slette.
        Kjøpere, venteliste, økonomi og de andre kattene dine vises ikke. Har fôrverten allerede konto, brukes den samme kontoen.
      </p>
      {isLoading ? <p role="status" className="mt-3 text-sm text-muted-foreground">Henter delinger…</p> : isError ? (
        <div className="mt-3 flex flex-wrap items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente delingene.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : shares.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{catName} er ikke delt med noen.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {shares.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 py-3">
              <div className="min-w-0 flex-1 basis-full sm:basis-0">
                <p className="break-words font-medium">{s.foster_name}</p>
                <p className="break-all text-sm text-muted-foreground">{s.foster_email} · delt {format(new Date(s.created_at), 'dd.MM.yyyy')}</p>
              </div>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => setRemoving(s)}>
                <UserMinus className="mr-2 h-4 w-4" />Trekk tilbake tilgang
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !invite.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Del {catName} med fôrvert</DialogTitle>
            <DialogDescription>Har fôrverten allerede konto, blir katten tilgjengelig på den kontoen. Nye fôrverter får en invitasjon på e-post og velger selv passord.</DialogDescription>
          </DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => {
              e.preventDefault();
              invite.mutate({ catId, name: form.name.trim(), email: form.email.trim() }, {
                onSuccess: (result) => {
                  setForm(null);
                  toast.success(result.invited ? 'Invitasjonen er sendt på e-post' : 'Fôrverten har allerede konto og ser katten ved neste innlogging');
                },
                onError: (error) => toast.error(error.message),
              });
            }}>
              <div className="space-y-1"><Label htmlFor="foster-name">Navn på fôrvert</Label><Input id="foster-name" required maxLength={120} autoComplete="off" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="foster-email">E-postadresse</Label><Input id="foster-email" type="email" required maxLength={255} autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Navnet og e-postadressen lagres så lenge delingen varer, og slettes når du trekker tilgangen tilbake.
                Notater på katten og kullene kan leses av fôrverten.
              </p>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={invite.isPending} onClick={() => setForm(null)}>Avbryt</Button>
                <Button type="submit" disabled={invite.isPending}>{invite.isPending ? 'Sender…' : 'Send invitasjon'}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => { if (!open && !revoke.isPending) setRemoving(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Trekke tilbake tilgangen?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.foster_name} ser ikke lenger {catName} eller kullene hennes. Det hun har lagt inn blir værende hos deg.
              Navnet og e-postadressen hennes slettes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoke.isPending}>Avbryt</AlertDialogCancel>
            <AlertDialogAction disabled={revoke.isPending} onClick={(e) => {
              e.preventDefault();
              if (!removing) return;
              revoke.mutate(removing.id, {
                onSuccess: () => { setRemoving(null); toast.success('Tilgangen er trukket tilbake'); },
                onError: (error) => toast.error(error.message),
              });
            }}>{revoke.isPending ? 'Fjerner…' : 'Trekk tilbake'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
