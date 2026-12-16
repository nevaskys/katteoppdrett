import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Baby, Cat, CheckCircle2, Loader2, Trophy, Wallet } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FeaturePreviewDialog, type FeatureKey } from '@/components/landing/FeaturePreviewDialog';

const features: { key: FeatureKey; icon: typeof Cat; title: string; text: string }[] = [
  { key: 'cats', icon: Cat, title: 'Kattene dine', text: 'Stamtavler, vekt og paringer samlet per katt.' },
  { key: 'kittens', icon: Baby, title: 'Kull og kattunger', text: 'Vektkurver, frister og status for hver kattunge.' },
  { key: 'economy', icon: Wallet, title: 'Økonomi', text: 'Inntekter, utgifter og kvitteringer per kull.' },
  { key: 'shows', icon: Trophy, title: 'Utstillinger', text: 'Dommerresultater og hva hver dommer har gitt.' },
];

function InterestForm() {
  const [email, setEmail] = useState('');
  const [catteryName, setCatteryName] = useState('');
  const [trap, setTrap] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const { error: invokeError } = await supabase.functions.invoke('request-access', {
        body: { email: email.trim(), catteryName: catteryName.trim() || undefined, trap: trap || undefined },
      });
      if (invokeError) {
        let message = 'Kunne ikke sende. Prøv igjen.';
        if (invokeError instanceof FunctionsHttpError) {
          const body = await invokeError.context.json().catch(() => null);
          if (body?.error) message = body.error;
        }
        setError(message);
        return;
      }
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="space-y-2 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
        <h2 className="text-xl font-semibold">Takk for interessen!</h2>
        <p className="text-sm text-muted-foreground">
          Vi har notert e-postadressen din. Du får en invitasjon på e-post hvis du får tilgang.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">Meld interesse</h2>
        <p className="text-sm text-muted-foreground">
          Nye kontoer opprettes med invitasjon. Å melde interesse gir ikke automatisk tilgang.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="interest-email">E-post</Label>
        <Input
          id="interest-email"
          type="email"
          required
          maxLength={255}
          autoComplete="email"
          placeholder="navn@epost.no"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="interest-cattery">Katterinavn (valgfritt)</Label>
        <Input
          id="interest-cattery"
          maxLength={120}
          autoComplete="organization"
          value={catteryName}
          onChange={(e) => setCatteryName(e.target.value)}
        />
      </div>
      {/* Hidden from people; a filled value marks an automated submission. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
      />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="h-11 w-full" disabled={sending}>
        {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Meld interesse
      </Button>
    </form>
  );
}

/** The public front page: what BreedingBoard is, a way to ask for access, and sign-in. */
export default function Landing() {
  const [preview, setPreview] = useState<FeatureKey | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2 text-lg font-semibold">
          <img src="/favicon.png" alt="" className="h-8 w-8 rounded-lg" />
          BreedingBoard
        </span>
        <Button asChild variant="outline">
          <Link to="/auth">Logg inn</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 pb-16 pt-6 md:pt-12">
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Hele oppdrettet ditt, samlet på ett sted
            </h1>
            <p className="text-lg text-muted-foreground">
              BreedingBoard er et verktøy for katteoppdrettere. Hold orden på katter, kull, kattunger, økonomi og
              utstillinger – fra mobilen eller datamaskinen.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <InterestForm />
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Trykk på ett av feltene under for å se hvordan den delen av appen ser ut.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ key, icon: Icon, title, text }) => (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => setPreview(key)}
                  className="w-full space-y-2 rounded-xl border bg-card p-5 text-left transition-colors hover:border-primary/50 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        <Link to="/personvern" className="underline hover:text-foreground">
          Personvern
        </Link>
      </footer>

      <FeaturePreviewDialog feature={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
