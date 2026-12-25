import { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { JudgingResult } from '@/hooks/useJudgingResults';
import { remainingText, titleSummary, type Award, type TitleStep } from '@/lib/showTitles';

const RULES_URL = 'https://www.nrr.no/wp-content/uploads/2026/11/08-NRRFIFe-Utstillingsreglement-UR-2026-2.pdf';
const ORDER: Award[] = ['CACC', 'CACJ', 'CAC', 'CAP', 'CACIB', 'CAPIB', 'CAGCIB', 'CAGPIB', 'CACS', 'CAPS', 'BIV', 'BIS', 'BOS'];
const nbDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('nb-NO');

function StepLine({ step }: { step: TitleStep }) {
  const judgesNeed = step.alternatives[0].judges;
  return (
    <div className="rounded-md border bg-muted/30 p-3 space-y-1">
      <p className="text-sm font-medium">
        {step.title}: {step.count} {step.cert}
      </p>
      <p className="text-sm">{step.met ? 'Kravene er oppfylt' : step.done ? 'Tittelen er oppnådd' : remainingText(step)}</p>
      {step.ageDeadline && !step.done && (
        <p className="text-xs text-muted-foreground">
          {step.title === 'JCH' ? 'Junior Champion: 8 til under 12 måneder.' : 'Kitten Champion: 4 til under 8 måneder.'}
          {' '}Sertifikatene må være vunnet før {nbDate(step.ageDeadline)}.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {step.cert} fra {step.judges} av minst {judgesNeed} ulike dommere.
        {step.count > 0 && ` · Land: ${step.countries.join(', ')}`}
      </p>
      <p className="text-xs text-muted-foreground">
        Bare dommere som har gitt {step.cert}, telles her. Flere {step.cert} fra samme dommer teller som flere sertifikater, men dommeren telles bare én gang.
      </p>
      {step.emsCodes.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Sertifikatene er registrert med ulike EMS-koder ({step.emsCodes.join(', ')}). Alle til samme tittel må være
          vunnet i samme variant/gruppe.
        </p>
      )}
    </div>
  );
}

interface Props {
  results: JudgingResult[];
  catName?: string;
  birthDate?: string;
}

export function ShowTitleProgress({ results, catName, birthDate }: Props) {
  const summary = useMemo(
    () =>
      titleSummary(
        results.map((r) => ({
          date: r.date,
          result: r.result,
          className: typeof r.structuredResult?.class === 'string' ? r.structuredResult.class : null,
          ems: typeof r.structuredResult?.emsCode === 'string' ? r.structuredResult.emsCode : null,
          judge: r.judge?.name,
          show: r.show?.name,
          location: r.show?.location,
        })),
        { name: catName, birthDate },
      ),
    [results, catName, birthDate],
  );

  const counted = ORDER.filter((a) => summary.counts[a]);
  if (counted.length === 0 && !summary.current) return null;

  return (
    <section aria-label="Sertifikater og titler" className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Sertifikater og titler</h3>
      </div>

      {counted.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {counted.map((a) => (
            <Badge key={a} variant="secondary" className="text-xs">
              {summary.counts[a]} {a}
            </Badge>
          ))}
        </div>
      )}

      <p className="text-sm">
        {summary.current ? <>Tittel nå: <strong>{summary.current}</strong>. </> : null}
        {summary.next ? <>Neste tittel: <strong>{summary.next.title}</strong>.</> : summary.current === 'JCH' || summary.current === 'KCH' ? 'Neste aldersklasse åpner for en ny tittel.' : 'Høyeste tittel er oppnådd.'}
      </p>

      {summary.next && <StepLine step={summary.next} />}
      {summary.juvenile.filter(step => step.title !== summary.next?.title).map((step) => <StepLine key={step.title} step={step} />)}

      {summary.merits.length > 0 && (
        <ul className="space-y-1 text-sm">
          {summary.merits.map((m) => (
            <li key={m.title}>
              <strong>{m.title}</strong>: {m.count} av {m.need} {m.label}
              {m.awarded ? ' – tittelen er oppnådd' : m.done ? ' – oppfylt' : ` – mangler ${m.remaining}`}
              {m.period && !m.awarded && (
                <span className="block text-xs text-muted-foreground">
                  Tidskrav: {m.period.years} år og 1 dag – {m.period.met ? 'oppfylt' : 'ikke oppfylt'}.<br />
                  Første: {nbDate(m.period.first)} · Siste: {nbDate(m.period.last)}.<br />
                  {!m.period.met && <>Et tellende {m.label} må være vunnet {nbDate(m.period.qualifyingDate)} eller senere.</>}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer py-1">Slik regnes det</summary>
        <div className="space-y-1.5 pt-1">
          <p>
            Tellingen bygger på resultatene som er registrert her, etter{' '}
            <a href={RULES_URL} target="_blank" rel="noreferrer" className="underline">
              FIFes utstillingsreglement med NRRs tillegg (2026 nr. 2)
            </a>
            . Titler godkjennes av NRR.
          </p>
          <p>
            Landet leses fra utstillingens navn. Utstillinger uten land i navnet regnes som norske.
          </p>
          <p>
            Det er ikke registrert om en utstilling var nasjonal eller internasjonal. CACIB, CAGCIB, CACS, DSM, JW og
            DSW gjelder bare internasjonale utstillinger.
          </p>
          <p>«Nominert BIS» telles ikke som BIS.</p>
          <p>KCH og JCH krever tre CACC eller CACJ fra tre forskjellige dommere på tre nasjonale og/eller internasjonale FIFe-utstillinger (§ 4.2). Kattungeklassen er 4 til under 8 måneder; ungdyrklassen er 8 til under 12 måneder (§ 5.4).</p>
          <p>
            DVM krever minst 10 BIV og DSM minst 10 BIS/BOS som voksen. For begge må det gå minst
            2 år og 1 dag mellom første og siste tellende resultat. Det er ikke nok at tiden har gått
            siden første resultat – et nytt tellende resultat må være vunnet etter tidsgrensen.
          </p>
          {summary.unknownClassBis > 0 && (
            <p>{summary.unknownClassBis} BIS/BOS mangler klasse og er ikke regnet med i DSM, JW eller DSW.</p>
          )}
        </div>
      </details>
    </section>
  );
}
