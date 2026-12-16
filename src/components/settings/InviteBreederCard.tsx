import { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

/** Only shown to the administrator: new accounts are created by invitation. */
export function InviteBreederCard() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const address = email.trim();
    if (!address) return;
    setSending(true);
    try {
      const { error } = await supabase.functions.invoke('invite-breeder', {
        body: { email: address, redirectTo: `${window.location.origin}/auth` },
      });
      if (error) {
        let message = 'Kunne ikke sende invitasjonen';
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => null);
          if (body?.error) message = body.error;
        }
        toast.error(message);
        return;
      }
      toast.success(`Invitasjon sendt til ${address}`);
      setEmail('');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          Inviter oppdretter
        </CardTitle>
        <CardDescription>
          Bare de du inviterer kan opprette konto. Oppdretteren får en e-post med lenke og velger selv passord.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="invite-email">E-post til oppdretteren</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="invite-email"
            type="email"
            placeholder="navn@epost.no"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                send();
              }
            }}
          />
          <Button type="button" onClick={send} disabled={sending || !email.trim()}>
            {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
            Send invitasjon
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
