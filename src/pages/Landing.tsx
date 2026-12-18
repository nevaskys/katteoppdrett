import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { CatsCategoryIcon, LittersCatIcon, EconomyCatIcon, ResultsCatIcon } from '@/components/CategoryCatIcons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PrivacyHint } from '@/components/PrivacyHint';
import motherCat from '@/assets/breedingboard-mother-cat.png.asset.json';
import kittens from '@/assets/breedingboard-kittens.png.asset.json';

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
    icon: CatsCategoryIcon,
    title: 'Mine katter',
    text: 'Hver katt har sin egen historie. Samle stamtavler, helseopplysninger, vekt og annen viktig informasjon på ett sted.',
  },
  {
    icon: LittersCatIcon,
    title: 'Kull og kattunger',
    text: 'Følg utviklingen fra paring til levering. Registrer vekt, følg hver kattunges utvikling og få statistikk basert på dine egne kull.',
  },
  {
    icon: EconomyCatIcon,
    title: 'Økonomi',
    text: 'Hva koster egentlig oppdrettet ditt? Ta bilde av kvitteringer, registrer inntekter og utgifter og få oversikt over økonomien.',
  },
  {
    icon: ResultsCatIcon,
    title: 'Utstillinger',
    text: 'Fra første bedømmelse til Supreme Champion. Ta bilde av dommerseddelen, få den digitalisert og sammenlign dommernes vurderinger over tid.',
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
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Nysgjerrig på å bli med?</h2>
        <p className="text-sm text-muted-foreground">
          Vi ønsker å gjøre oppdretterhverdagen litt enklere.
        </p>
        <p className="text-sm text-muted-foreground">
          Meld din interesse for en invitasjon til BreedingBoard.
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
      <PrivacyHint />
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
              Fra første paring til kattungene flytter hjemmefra. Med BreedingBoard får du oversikt over kattene dine,
              kull, helse, økonomi og utstillinger – enten du sitter ved datamaskinen eller har hendene fulle av kattunger.
            </p>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 aspect-[1503/657] w-full"
            >
              <CatShape
                url={motherCat.url}
                testId="landing-cat-silhouette"
                className="absolute inset-0 bg-primary/20"
              />
              <CatShape
                url={kittens.url}
                testId="landing-kittens"
                className="absolute inset-0 bg-[color-mix(in_srgb,hsl(var(--primary))_50%,hsl(var(--background)))]"
              />
            </div>
          </div>
          <div className="rounded-2xl border bg-card/95 p-6 shadow-lg shadow-primary/5">
            <InterestForm />
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="space-y-2 rounded-xl border bg-card p-5">
              <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="h-12 w-12" />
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
