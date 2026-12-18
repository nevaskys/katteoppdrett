import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cat, CheckCircle2, Loader2, Trophy, Wallet } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { LitterIcon } from '@/components/LitterIcon';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import catSilhouette from '@/assets/breedingboard-cat-fluffy-standing.png.asset.json';
import sittingCat from '@/assets/breedingboard-cat-sitting.png.asset.json';

/** One cat silhouette, coloured by its background class. */
function CatShape({ url, className, testId }: { url: string; className: string; testId: string }) {
  return (
    <div
      data-testid={testId}
      className={className}
      style={{
        maskImage: `url(${url})`,
        WebkitMaskImage: `url(${url})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'bottom',
        WebkitMaskPosition: 'bottom',
      }}
    />
  );
}

const features = [
  {
    icon: Cat,
    title: 'Kattene dine',
    text: 'Legg inn stamtavler, helseopplysninger og vekt – alt om hver katt på ett sted.',
  },
  {
    icon: LitterIcon,
    iconClass: '-translate-y-1',
    title: 'Kull og kattunger',
    text: 'Legg inn paringer og følg vekten til hver kattunge dag for dag. Du får din egen statistikk, bygget på dine egne kull.',
  },
  {
    icon: Wallet,
    title: 'Økonomi',
    text: 'Ta bilde av kvitteringen og legg inn inntekter og utgifter på sekunder. Se hva oppdrettet ditt faktisk koster.',
  },
  {
    icon: Trophy,
    title: 'Utstillinger',
    text: 'Ta bilde av dommerseddelen og få den som maskinskrevet tekst. Se hva hver dommer tidligere har ment om nettopp din katt.',
  },
];

function InterestForm() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [catteryName, setCatteryName] = useState('');
  const [breeds, setBreeds] = useState('');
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
        body: {
          email: email.trim(),
          fullName: fullName.trim(),
          catteryName: catteryName.trim() || undefined,
          breeds: breeds.trim() || undefined,
          trap: trap || undefined,
        },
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
        <Label htmlFor="interest-name">Fullt navn</Label>
        <Input
          id="interest-name"
          required
          maxLength={200}
          autoComplete="name"
          placeholder="Kari Nordmann"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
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
      <div className="space-y-2">
        <Label htmlFor="interest-breeds">Rase(r) (valgfritt)</Label>
        <Input
          id="interest-breeds"
          maxLength={200}
          placeholder="Neva Masquerade, sibirkatt"
          value={breeds}
          onChange={(e) => setBreeds(e.target.value)}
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
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-background">
      <div aria-hidden="true" className="pointer-events-none absolute -left-48 top-32 -z-10 h-[650px] w-[650px] rounded-full bg-accent/50 blur-3xl" />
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
          <div className="relative space-y-4 pb-52 sm:pb-64">
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Hele oppdrettet ditt, samlet på ett sted
            </h1>
            <p className="text-lg text-muted-foreground">
              BreedingBoard er et verktøy for katteoppdrettere. Hold orden på katter, kull, kattunger, økonomi og
              utstillinger – fra mobilen eller datamaskinen.
            </p>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 flex h-48 w-full items-end justify-center sm:h-60"
            >
              <CatShape
                url={catSilhouette.url}
                testId="landing-cat-silhouette"
                className="aspect-[1147/943] h-full bg-primary/20"
              />
              <CatShape
                url={sittingCat.url}
                testId="landing-cat-sitting"
                className="relative z-10 -ml-14 aspect-[950/1039] h-[68%] bg-[color-mix(in_srgb,hsl(var(--primary))_50%,hsl(var(--background)))] sm:-ml-[4.5rem]"
              />
            </div>
          </div>
          <div className="rounded-2xl border bg-card/95 p-6 shadow-lg shadow-primary/5">
            <InterestForm />
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, iconClass, title, text }) => (
            <li key={title} className="space-y-2 rounded-xl border bg-card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className={cn('h-5 w-5', iconClass)} />
              </span>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        <Link to="/personvern" className="underline hover:text-foreground">
          Personvern
        </Link>
      </footer>
    </div>
  );
}
