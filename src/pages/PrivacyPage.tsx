import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// Who answers for the personal data, and where to reach them.
const CONTROLLER = 'BreedingBoard';
const CONTACT_EMAIL = 'nevaskys@gmail.com';
const UPDATED = '20. desember 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Tilbake
        </Link>

        <header className="space-y-1">
          <h1 className="text-2xl font-bold">Personvern</h1>
          <p className="text-sm text-muted-foreground">Sist oppdatert {UPDATED}</p>
        </header>

        <Section title="Hvem er ansvarlig">
          <p>
            {CONTROLLER} er ansvarlig for personopplysningene i appen. Har du spørsmål, skriver du til{' '}
            <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </Section>

        <Section title="Hva vi lagrer om deg">
          <ul className="list-disc space-y-1 pl-5">
            <li>E-postadressen du logger inn med. Passordet lagres kryptert og kan ikke leses av oss.</li>
            <li>Det du selv fyller inn om oppdrettet: navn på oppdrettet, kontakt-e-post, telefon, adresse og nettside.</li>
            <li>
              Det du registrerer i appen: katter, kull, kattunger, vekt, paringer, utstillingsresultater, oppgaver,
              økonomi, bilder og kvitteringer.
            </li>
            <li>Forslag du sender inn fra appen.</li>
            <li>
              Forsikring du registrerer på katter, kull og kattunger: selskap, forsikringstaker, dekning, egenandel,
              premie og datoer, og forsikringsbevis og vilkår du laster opp. Polisenummer, kundenummer og
              fødselsnummer skal ikke registreres – sladd dem før du laster opp. Ber du appen lese et dokument,
              sendes det til en AI-tjeneste som foreslår opplysninger du selv kontrollerer før noe lagres.
            </li>
            <li>
              Hvis du melder interesse på forsiden: e-postadressen, det fulle navnet, katterinavnet og rasene du
              oppgir. Det brukes bare til å vurdere og sende deg en invitasjon.
            </li>
          </ul>
        </Section>

        <Section title="Hvem som kan se det">
          <p>
            Bare du ser det du har registrert. Andre oppdrettere har ikke tilgang til dine katter, kull, bilder eller
            kvitteringer. Forslag du sender inn kan leses av den som driver appen.
          </p>
          <p>
            Unntaket er når du selv deler en hunnkatt med en fôrvert. Da ser fôrverten den katten og kullene hennes:
            kattunger, vekt, notater, bilder av kattungene, fødselslogg og utstillingsresultater for den delte katten. Fôrverten kan legge inn og endre, også utstillingsresultater for den delte katten, men ikke
            slette. Kjøpere, venteliste, økonomi, kvitteringer, helserapporter og de andre kattene dine vises ikke. Du
            kan trekke tilgangen tilbake når som helst.
          </p>
        </Section>

        <Section title="Hvis du er fôrvert">
          <p>
            Når en oppdretter deler en katt med deg, lagrer vi navnet ditt og e-postadressen din, slik oppdretteren har
            skrevet dem inn, og e-postadressen du logger inn med. Oppdretteren ser navnet ditt ved det du legger inn
            eller endrer.
          </p>
          <p>
            Når oppdretteren trekker tilgangen tilbake, slettes navnet og e-postadressen fra delingen.
            Har du en egen oppdretterkonto fra før, beholder du kontoen og dine egne registreringer.
            En konto opprettet bare for fôrvertdeling slettes når ingenting lenger er delt med den.
            Det du har registrert om katten og kullene blir værende hos oppdretteren, uten navnet ditt.
          </p>
        </Section>

        <Section title="Ditt ansvar">
          <p>
            Du har selv ansvar for det du legger inn i appen. Ikke legg inn sensitive opplysninger, for eksempel
            helseopplysninger om personer, fødselsnummer, kontonummer eller passord.
          </p>
          <p>
            Du kan skrive inn opplysninger om andre, for eksempel hvem som har reservert eller kjøpt en kattunge. Det er
            du som velger hva du lagrer om dem. Lagre bare det du trenger.
          </p>
        </Section>

        <Section title="Hvorfor vi lagrer det">
          <p>
            Vi lagrer opplysningene for at du skal kunne logge inn og bruke appen til å holde oversikt over oppdrettet.
            Vi selger ikke opplysningene og bruker dem ikke til reklame.
          </p>
        </Section>

        <Section title="Hvor det lagres og hvem som får det">
          <ul className="list-disc space-y-1 pl-5">
            <li>Appen og alt du lagrer i den ligger hos Lovable, som leverer drift og lagring for oss.</li>
            <li>
              Når du ber appen lese et bilde, for eksempel en stamtavle, et vektnotat eller en dommerseddel, sendes bildet
              gjennom Lovable til en AI-tjeneste fra OpenAI eller Google for å bli lest. Ikke last opp bilder med
              opplysninger du ikke vil dele på den måten.
            </li>
          </ul>
        </Section>

        <Section title="Hva som lagres i nettleseren din">
          <p>
            Appen lagrer innloggingen din, valgt språk, lys eller mørk modus og pakkelisten for utstilling i nettleseren
            din, slik at du slipper å velge på nytt. Dette brukes ikke til å spore deg.
          </p>
          <p>
            Driftsleverandøren vår setter én strengt nødvendig informasjonskapsel. Den sørger for at hver side du laster
            kommer fra samme versjon av nettstedet. Den inneholder ingen opplysninger om deg og utløper innen 7 dager.
          </p>
        </Section>

        <Section title="Besøksstatistikk">
          <p>
            Vi bruker Lovables besøksstatistikk. Den bruker ingen informasjonskapsler, lagrer ingenting på enheten din,
            beholder ikke IP-adresser og identifiserer ikke besøkende. Lovable samler inn disse dataene for oss.{' '}
            <a className="text-primary underline" href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">
              Lovables personvernerklæring
            </a>{' '}
            forklarer hvordan de håndterer dem.
          </p>
          <p>
            Statistikken viser hvilke sider som besøkes, hvor besøkende kom fra, land, nettleser, operativsystem og type
            enhet, hvor lenge de blir, hvor raskt sidene lastes, feil, og hvilke knapper og lenker som klikkes.
            Detaljerte data lagres i 90 dager og daglige sammendrag i ett år.
          </p>
          <p>
            Vi registrerer klikk og andre handlinger for alle besøkende, med mindre nettleseren din sender et Global
            Privacy Control-signal. Vi teller grunnleggende besøksstatistikk for alle besøkende: besøkte sider, tid på
            siden, sidehastighet og feil. Dette bruker ingen informasjonskapsler og identifiserer deg ikke.
          </p>
        </Section>

        <Section title="Hvor lenge vi lagrer det">
          <p>
            Det du har registrert blir liggende til du sletter det selv eller ber oss slette kontoen din. Da sletter vi
            kontoen og det som hører til den.
          </p>
        </Section>

        <Section title="Dine rettigheter">
          <p>
            Du kan be om å få vite hva vi har lagret om deg, få rettet det som er feil, få en kopi, eller få det slettet.
            Skriv til{' '}
            <a className="text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Du kan også klage
            til Datatilsynet.
          </p>
        </Section>
      </div>
    </div>
  );
}
