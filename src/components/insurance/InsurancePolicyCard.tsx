import { useRef, useState } from 'react';
import { format } from 'date-fns';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CostEntryDialog, type CostEntryPreset } from '@/components/economy/CostEntryDialog';
import { formatKr } from '@/hooks/useCostEntries';
import { healthFileLabel } from '@/lib/catHealth';
import {
  POLICY_STATE_LABELS, PREMIUM_PERIODS, TEXT_FIELDS, formFromPolicy, insuranceTotals, policyState, termsInForce, waitingEnds,
  type InsuranceCost, type InsurancePolicy, type PremiumPeriod,
} from '@/lib/insurance';
import {
  useAddInsuranceTerms, useDeleteInsurancePolicy, useDeleteInsuranceTerms, useInsuranceFileUrls, useInsuranceTerms,
  type InsuranceTarget,
} from '@/hooks/useInsurance';
import { InsuranceDialog } from './InsuranceDialog';
import { RedactionHint } from './InsuranceHints';

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO');
const today = () => format(new Date(), 'yyyy-MM-dd');

function FileLinks({ paths }: { paths: string[] }) {
  const { data: urls = {}, isError } = useInsuranceFileUrls(paths);
  if (!paths.length) return null;
  if (isError) return <p role="alert" className="text-sm text-destructive">Kunne ikke hente vedleggene.</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {paths.map((path) => (
        <li key={path}>
          {urls[path]
            ? <a href={urls[path]} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded border px-2 text-sm underline-offset-2 hover:underline"><FileText className="h-4 w-4" />{healthFileLabel(path)}</a>
            : <span className="inline-flex min-h-9 items-center gap-1 rounded border px-2 text-sm text-muted-foreground"><FileText className="h-4 w-4" />{healthFileLabel(path)}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Every upload of the terms is kept as its own version, so the ones that applied earlier can be found again. */
function TermsVersions({ policyId }: { policyId: string }) {
  const { data: terms = [], isLoading, isError } = useInsuranceTerms(policyId);
  const add = useAddInsuranceTerms(policyId);
  const remove = useDeleteInsuranceTerms(policyId);
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ label: '', validFrom: today(), notes: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [lookup, setLookup] = useState('');
  const current = termsInForce(terms, today());
  const found = lookup ? termsInForce(terms, lookup) : null;

  const submit = async () => {
    if (!draft.label.trim() || !draft.validFrom || !files.length) { setError('Gi versjonen et navn, en «gjelder fra»-dato og legg ved vilkårene.'); return; }
    setError('');
    try {
      await add.mutateAsync({ ...draft, files });
      setAdding(false); setFiles([]); setDraft({ label: '', validFrom: today(), notes: '' });
    } catch { setError('Kunne ikke lagre versjonen. Prøv igjen.'); }
  };

  return (
    <div className="space-y-3 pt-2">
      {isLoading && <p role="status" className="text-sm text-muted-foreground">Henter vilkår …</p>}
      {isError && <p role="alert" className="text-sm text-destructive">Kunne ikke hente vilkårene.</p>}
      {!isLoading && !isError && terms.length === 0 && <p className="text-sm text-muted-foreground">Ingen vilkår lagt inn ennå.</p>}
      {terms.length > 1 && (
        <div>
          <Label htmlFor={`terms-lookup-${policyId}`}>Finn vilkårene som gjaldt på en dato</Label>
          <Input id={`terms-lookup-${policyId}`} type="date" value={lookup} onChange={(e) => setLookup(e.target.value)} className="max-w-48" />
          {lookup && <p role="status" className="mt-1 text-sm">{found ? `Den datoen gjaldt «${found.label}» (fra ${day(found.valid_from)}).` : 'Ingen registrerte vilkår gjaldt så tidlig.'}</p>}
        </div>
      )}
      <ul className="space-y-2">
        {terms.map((version) => (
          <li key={version.id} className={`space-y-2 rounded-lg border p-3 ${found?.id === version.id ? 'border-primary' : ''}`} data-testid="terms-version">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium break-words">{version.label}</p>
              <div className="flex items-center gap-2">
                {current?.id === version.id ? <Badge>Gjeldende</Badge> : <Badge variant="outline">{version.valid_from > today() ? 'Kommende' : 'Tidligere'}</Badge>}
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" aria-label={`Slett versjonen ${version.label}`} disabled={remove.isPending}
                  onClick={() => { if (window.confirm(`Slette versjonen «${version.label}» og filene i den?`)) remove.mutate(version); }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Gjelder fra {day(version.valid_from)} · lagt inn {new Date(version.created_at).toLocaleDateString('nb-NO')}</p>
            {version.notes && <p className="text-sm break-words">{version.notes}</p>}
            <FileLinks paths={version.files} />
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="space-y-3 rounded-lg border p-3">
          <RedactionHint />
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label htmlFor={`terms-label-${policyId}`}>Navn på versjonen</Label><Input id={`terms-label-${policyId}`} value={draft.label} placeholder="F.eks. Vilkår 2027" onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></div>
            <div><Label htmlFor={`terms-from-${policyId}`}>Gjelder fra</Label><Input id={`terms-from-${policyId}`} type="date" value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} /></div>
          </div>
          <div><Label htmlFor={`terms-notes-${policyId}`}>Kort notat</Label><Input id={`terms-notes-${policyId}`} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></div>
          {files.length > 0 && <p className="text-sm break-words">{files.map((file) => file.name).join(', ')}</p>}
          <Button type="button" variant="outline" className="min-h-11" onClick={() => fileRef.current?.click()}>Velg vilkår (PDF eller bilde)</Button>
          <input ref={fileRef} type="file" accept="application/pdf,image/*" multiple className="hidden" aria-label="Velg vilkår"
            onChange={(e) => { setFiles(Array.from(e.target.files ?? []).filter((f) => f.type === 'application/pdf' || f.type.startsWith('image/'))); e.target.value = ''; }} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={add.isPending} onClick={() => { setAdding(false); setError(''); }}>Avbryt</Button>
            <Button type="button" disabled={add.isPending} onClick={submit}>{add.isPending ? 'Lagrer…' : 'Lagre versjon'}</Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setAdding(true)}><Plus className="mr-2 h-4 w-4" />Ny versjon av vilkårene</Button>
      )}
      <p className="text-xs text-muted-foreground">En versjon endres ikke etter at den er lagret. Kommer det nye vilkår, legger du dem inn som en ny versjon.</p>
    </div>
  );
}

export function InsurancePolicyCard({ policy, target, costs }: { policy: InsurancePolicy; target: InsuranceTarget; costs: InsuranceCost[] }) {
  const remove = useDeleteInsurancePolicy();
  const [editing, setEditing] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [preset, setPreset] = useState<CostEntryPreset | null>(null);
  const form = formFromPolicy(policy);
  const state = policyState(policy, today());
  const totals = insuranceTotals(costs, policy.id);
  const waitEnd = waitingEnds(policy);
  const link = {
    insurancePolicyId: policy.id, date: today(), catId: policy.cat_id ?? '', litterId: policy.litter_id ?? '',
    kittenId: policy.kitten_id ?? '', relatedTo: policy.scope === 'kitten' ? target.name : '',
  };
  const dates = [
    policy.start_date && `Fra ${day(policy.start_date)}`,
    waitEnd && `karenstid ${policy.waiting_days} dager (over ${day(waitEnd)})`,
    policy.renewal_date && `fornyes ${day(policy.renewal_date)}`,
    policy.end_date && `utløper ${day(policy.end_date)}`,
  ].filter(Boolean);

  return (
    <article className="space-y-3 rounded-lg border bg-background p-3" data-testid="insurance-policy">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-semibold break-words">{policy.company}</h4>
          {policy.insurance_type && <p className="text-sm text-muted-foreground break-words">{policy.insurance_type}</p>}
        </div>
        <div className="flex items-center gap-1">
          <Badge variant={state === 'active' ? 'secondary' : 'outline'}>{POLICY_STATE_LABELS[state]}</Badge>
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label={`Rediger forsikringen hos ${policy.company}`} onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" aria-label={`Slett forsikringen hos ${policy.company}`} disabled={remove.isPending}
            onClick={() => { if (window.confirm(`Slette forsikringen hos ${policy.company}, med vedlegg, vilkår og påminnelser? Økonomipostene beholdes.`)) remove.mutate(policy); }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>
      {remove.isError && <p role="alert" className="text-sm text-destructive">Kunne ikke slette forsikringen.</p>}
      {dates.length > 0 && <p className="text-sm break-words">{dates.join(' · ')}</p>}
      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {policy.premium != null && <div><dt className="inline text-muted-foreground">Premie: </dt><dd className="inline">{formatKr(Number(policy.premium))} {PREMIUM_PERIODS[policy.premium_period as PremiumPeriod] ?? ''}</dd></div>}
        {TEXT_FIELDS.filter(([key]) => form[key]).map(([key, label]) => (
          <div key={key} className="break-words"><dt className="inline text-muted-foreground">{label}: </dt><dd className="inline">{form[key]}</dd></div>
        ))}
        {policy.breeding_change_date && <div className="break-words"><dt className="inline text-muted-foreground">Endring i avlsforsikringen: </dt><dd className="inline">{day(policy.breeding_change_date)}{policy.breeding_change_note ? ` – ${policy.breeding_change_note}` : ''}</dd></div>}
        {policy.notes && <div className="break-words sm:col-span-2"><dt className="inline text-muted-foreground">Notat: </dt><dd className="inline">{policy.notes}</dd></div>}
      </dl>
      <FileLinks paths={policy.files} />

      <details className="rounded-lg border px-3 py-2" onToggle={(e) => setTermsOpen((e.target as HTMLDetailsElement).open)}>
        <summary className="min-h-9 cursor-pointer text-sm font-medium leading-9">Vilkår og tidligere versjoner</summary>
        {termsOpen && <TermsVersions policyId={policy.id} />}
      </details>

      <details className="rounded-lg border px-3 py-2">
        <summary className="min-h-9 cursor-pointer text-sm font-medium leading-9">
          Økonomi: premier {formatKr(totals.premiums)} · veterinær {formatKr(totals.vet)} · utbetalt {formatKr(totals.payouts)}
        </summary>
        <div className="space-y-2 pt-2">
          <p className="text-sm text-muted-foreground">Postene lagres i Økonomi, knyttet til {target.name} og denne forsikringen. Der kan de endres og slettes.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setPreset({ ...link, title: `Forsikringspremie – ${policy.company}`, category: 'forsikring', amount: policy.premium != null ? String(policy.premium).replace('.', ',') : '' })}>Før premie</Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setPreset({ ...link, title: 'Veterinærutgift', category: 'veterinær' })}>Før veterinærutgift</Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setPreset({ ...link, title: `Forsikringsutbetaling – ${policy.company}`, direction: 'income', category: 'inntekt' })}>Før utbetaling</Button>
          </div>
        </div>
      </details>

      {editing && <InsuranceDialog target={target} policy={policy} onClose={() => setEditing(false)} />}
      {preset && <CostEntryDialog preset={preset} onClose={() => setPreset(null)} />}
    </article>
  );
}
