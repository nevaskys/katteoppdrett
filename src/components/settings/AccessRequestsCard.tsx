import { Inbox, Loader2, Trash2, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  type AccessRequest,
  useAccessRequests,
  useInviteFromRequest,
  useRemoveAccessRequest,
} from '@/hooks/useAccessRequests';

function RequestRow({ request }: { request: AccessRequest }) {
  const invite = useInviteFromRequest();
  const remove = useRemoveAccessRequest();
  const invited = request.status === 'invited';
  const details = [
    request.catteryName,
    request.breeds,
    `Meldt ${new Date(request.createdAt).toLocaleDateString('nb-NO')}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 text-sm font-medium">{request.fullName || request.email}</span>
        {invited && <Badge variant="secondary">Invitert</Badge>}
      </div>
      <p className="min-w-0 break-all text-xs text-muted-foreground">{request.email}</p>
      <p className="text-xs text-muted-foreground">{details}</p>
      <div className="flex flex-wrap gap-2">
        {!invited && (
          <Button
            type="button"
            size="sm"
            disabled={invite.isPending}
            onClick={() =>
              invite.mutate(request.email, {
                onSuccess: () => toast.success(`Invitasjon sendt til ${request.email}`),
                onError: (e) => toast.error(e.message),
              })
            }
          >
            {invite.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
            Send invitasjon
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={remove.isPending}
          aria-label={`Fjern ${request.email}`}
          onClick={() => remove.mutate(request.id, { onError: () => toast.error('Kunne ikke fjerne meldingen') })}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Fjern
        </Button>
      </div>
    </li>
  );
}

/** Only shown to the administrator: who has asked for access from the front page. */
export function AccessRequestsCard() {
  const { data: requests, isLoading, isError } = useAccessRequests(true);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Inbox className="h-5 w-5" />
          Interessemeldinger
        </CardTitle>
        <CardDescription>
          Oppdrettere som har meldt interesse på forsiden. Ingen får tilgang før du sender invitasjon.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Kunne ikke hente interessemeldingene.</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen har meldt interesse ennå.</p>
        ) : (
          <ul className="space-y-2">
            {requests.map((r) => (
              <RequestRow key={r.id} request={r} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
