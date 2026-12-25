import { useRef, useState } from 'react';
import { Loader2, Paperclip, Sparkles, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PrivacyHint } from '@/components/PrivacyHint';
import { healthFileLabel } from '@/lib/catHealth';
import {
  EMPTY_INSURANCE_FORM, FIELD_LABELS, PREMIUM_PERIODS, applySuggestions, formFromPolicy, insuranceFormError,
  type InsuranceForm, type InsurancePolicy, type PremiumPeriod,
} from '@/lib/insurance';
import { useReadInsuranceDocument, useSaveInsurancePolicy, type InsuranceTarget } from '@/hooks/useInsurance';
import { InsuranceDisclaimer, RedactionHint } from './InsuranceHints';
import { cn } from '@/lib/utils';

const SCOPE_TITLE = { cat: 'Forsikring på', litter: 'Kullforsikring for', kitten: 'Forsikring på kattungen' };

export function InsuranceDialog({ target, policy, onClose }: { target: InsuranceTarget; policy?: InsurancePolicy; onClose: () => void }) {
  const save = useSaveInsurancePolicy(target);
  const read = useReadInsuranceDocument();
  const [form, setForm] = useState<InsuranceForm>(policy ? formFromPolicy(policy) : EMPTY_INSURANCE_FORM);
  const [kept, setKept] = useState(policy?.files ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [approved, setApproved] = useState(false);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const readRef = useRef<HTMLInputElement>(null);
  const busy = save.isPending || read.isPending;

  const set = (key: keyof InsuranceForm, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const accepted = (files: FileList | null) =>
    Array.from(files ?? []).filter((file) => file.type === 'application/pdf' || file.type.startsWith('image/'));
  const marked = (key: string) => (suggested.includes(key) ? 'border-amber-400 bg-amber-50' : '');

  const readDocument = async (files: FileList | null) => {
    const [file] = accepted(files);
    if (!file) return;
    setError('');
    setNewFiles((prev) => [...prev, file]);
    try {
      const suggestion = await read.mutateAsync(file);
      const result = applySuggestions(form, suggestion);
      setForm(result.form);
      setSuggested((prev) => [...new Set([...prev, ...result.fields])]);
      setApproved(false);
      setComment(result.fields.length ? suggestion.comment ?? '' : 'Fant ingen nye opplysninger i dokumentet. Fyll inn selv.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kunne ikke lese dokumentet.');
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const problem = insuranceFormError(form)
      ?? (suggested.length && !approved ? 'Kryss av for at du har kontrollert forslagene mot dokumentet før du lagrer.' : null);
    if (problem) { setError(problem); return; }
    setError('');
    try {
      await save.mutateAsync({ form, keptFiles: kept, removedFiles: (policy?.files ?? []).filter((path) => !kept.includes(path)), newFiles });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kunne ikke lagre. Opplysningene står her fortsatt, så du kan prøve igjen.');
    }
  };

  const field = (key: keyof InsuranceForm, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div>
      <Label htmlFor={`ins-${key}`}>{label}</Label>
      <Input id={`ins-${key}`} value={String(form[key] ?? '')} onChange={(e) => set(key, e.target.value)} className={marked(key)} {...props} />
    </div>
  );
  const area = (key: keyof InsuranceForm, label: string, placeholder = '') => (
    <div>
      <Label htmlFor={`ins-${key}`}>{label}</Label>
      <Textarea id={`ins-${key}`} rows={2} value={String(form[key] ?? '')} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} className={marked(key)} />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{policy ? 'Rediger forsikring' : 'Ny forsikring'}</DialogTitle>
          <DialogDescription>{SCOPE_TITLE[target.scope]} {target.name}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">Hent forslag fra forsikringsbeviset</p>
            <RedactionHint />
            <Button type="button" variant="outline" className="min-h-11 w-full" disabled={busy} onClick={() => readRef.current?.click()}>
              {read.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {read.isPending ? 'Leser dokumentet …' : 'Les fra bilde eller PDF'}
            </Button>
            <input ref={readRef} type="file" accept="application/pdf,image/*" className="hidden" aria-label="Les forsikringsbevis fra bilde eller PDF"
              onChange={(e) => { readDocument(e.target.files); e.target.value = ''; }} />
            <p className="text-xs text-muted-foreground">Teller som én bildelesing. Ingenting lagres før du har kontrollert forslagene og trykket Lagre.</p>
          </div>

          {suggested.length > 0 && (
            <div role="status" className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
              <p className="font-medium">Forslag fra dokumentet – kontroller hvert felt</p>
              <p>Feltene som er markert gult er foreslått: {suggested.map((key) => FIELD_LABELS[key] ?? key).join(', ')}.</p>
              {comment && <p>{comment}</p>}
              <label className="flex min-h-11 items-center gap-2 font-medium">
                <Checkbox checked={approved} onCheckedChange={(value) => setApproved(value === true)} />
                Jeg har kontrollert opplysningene mot dokumentet
              </label>
            </div>
          )}
          {suggested.length === 0 && comment && <p role="status" className="text-sm text-muted-foreground">{comment}</p>}

          {field('company', 'Forsikringsselskap *')}
          <div className="grid gap-3 sm:grid-cols-2">
            {field('policyholder', 'Forsikringstaker', { placeholder: 'Navn' })}
            {field('insuranceType', 'Forsikringstype', { placeholder: 'F.eks. veterinær og liv' })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {field('vetCover', 'Veterinærdekning', { placeholder: 'F.eks. inntil 60 000 kr' })}
            {field('lifeCover', 'Livsforsikring', { placeholder: 'F.eks. 15 000 kr' })}
            {field('breedingCover', 'Avlsforsikring')}
            {field('hiddenDefectsCover', 'Skjulte feil')}
          </div>
          {field('deductible', 'Egenandel', { placeholder: 'F.eks. 1 500 kr + 20 %' })}
          <div className="grid grid-cols-2 gap-3">
            {field('premium', 'Premie (kr)', { inputMode: 'decimal' })}
            <div>
              <Label htmlFor="ins-period">Premien gjelder</Label>
              <Select value={form.premiumPeriod} onValueChange={(value) => set('premiumPeriod', value as PremiumPeriod)}>
                <SelectTrigger id="ins-period"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PREMIUM_PERIODS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {field('startDate', 'Startdato', { type: 'date' })}
            {field('waitingDays', 'Karenstid (dager)', { inputMode: 'numeric' })}
            {field('renewalDate', 'Fornyelsesdato', { type: 'date' })}
            {field('endDate', 'Utløpsdato', { type: 'date' })}
          </div>
          <p className="text-xs text-muted-foreground">
            Datoene gir påminnelser i Oppgaver: 30 dager før fornyelse og utløp, og den dagen karenstiden er over.
          </p>
          {area('reservations', 'Reservasjoner', 'Det selskapet har reservert seg mot for dette dyret')}
          {area('limitations', 'Begrensninger', 'F.eks. aldersgrenser eller maksbeløp')}
          <div className="grid gap-3 sm:grid-cols-2">
            {field('breedingChangeDate', 'Endring i avlsforsikringen (dato)', { type: 'date' })}
            {field('breedingChangeNote', 'Hva endres', { placeholder: 'F.eks. avlsdekning opphører' })}
          </div>
          {area('notes', 'Notat')}

          <div className="space-y-2">
            <Label>Forsikringsbevis (PDF eller bilde)</Label>
            {(kept.length > 0 || newFiles.length > 0) && (
              <ul className="space-y-1 text-sm">
                {kept.map((path) => (
                  <li key={path} className="flex items-center justify-between gap-2 rounded border px-2 py-1">
                    <span className="min-w-0 break-words">{healthFileLabel(path)}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Fjern ${healthFileLabel(path)}`} onClick={() => setKept(kept.filter((p) => p !== path))}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
                {newFiles.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded border px-2 py-1">
                    <span className="min-w-0 break-words">{file.name}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Fjern ${file.name}`} onClick={() => setNewFiles(newFiles.filter((_, i) => i !== index))}><X className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            )}
            <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={() => fileRef.current?.click()}><Paperclip className="mr-2 h-4 w-4" />Legg ved forsikringsbevis</Button>
            <input ref={fileRef} type="file" accept="application/pdf,image/*" multiple className="hidden" aria-label="Legg ved forsikringsbevis"
              onChange={(e) => { setNewFiles((prev) => [...prev, ...accepted(e.target.files)]); e.target.value = ''; }} />
            <p className="text-xs text-muted-foreground">Vilkår legger du inn som egne versjoner på forsikringen etter at den er lagret.</p>
          </div>

          <p className={cn('text-xs text-muted-foreground')}>Polisenummer, kundenummer og fødselsnummer skal ikke skrives inn noe sted.</p>
          <PrivacyHint />
          <InsuranceDisclaimer />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Avbryt</Button>
            <Button type="submit" disabled={busy}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
