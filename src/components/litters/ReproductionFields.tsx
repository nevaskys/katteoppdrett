import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PrivacyHint } from '@/components/PrivacyHint';
import { Reproduction, REPRODUCTION_OUTCOMES } from '@/lib/reproduction';

export function ReproductionFields({ value, onChange }: { value: Reproduction; onChange: (r: Reproduction) => void }) {
  const change = (fields: Partial<Reproduction>) => onChange({ ...value, ...fields });
  return <section className="space-y-4 rounded-lg border p-4" aria-label="Drektighet og utfall">
    <h3 className="font-semibold">Drektighet og utfall</h3>
    <div className="flex items-center gap-2"><Checkbox id="historical-pregnancy" checked={value.historical} onCheckedChange={v => change({ historical: v === true })} /><Label htmlFor="historical-pregnancy">Historisk registrering – ingen nye varsler eller oppgaver</Label></div>
    <div className="flex items-center gap-2"><Checkbox id="confirmed-pregnancy" checked={value.confirmed} onCheckedChange={v => change({ confirmed: v === true })} /><Label htmlFor="confirmed-pregnancy">Drektighet bekreftet</Label></div>
    <div className="space-y-2"><Label htmlFor="pregnancy-outcome">Utfall</Label><Select value={value.outcome} onValueChange={v => change({ outcome: v as Reproduction['outcome'] })}><SelectTrigger id="pregnancy-outcome"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(REPRODUCTION_OUTCOMES).map(([key,label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
    <div className="flex items-center gap-2"><Checkbox id="partial-miscarriage" checked={value.partialMiscarriage} onCheckedChange={v => change({ partialMiscarriage: v === true })} /><Label htmlFor="partial-miscarriage">Spontanabort – deler av kullet</Label></div>
    <p className="text-xs text-muted-foreground">Delvis spontanabort kan stå sammen med fødsel. Døde fostre telles ikke som fødte kattunger. Registrer fødte kattunger som vanlig under Fødsel.</p>
    <div className="space-y-2"><Label htmlFor="dead-fetuses">Antall døde fostre, dersom kjent</Label><Input id="dead-fetuses" type="number" min="0" max="100" value={value.deadFetuses ?? ''} onChange={e => change({ deadFetuses: e.target.value === '' ? null : Number(e.target.value) })} /></div>
    <div className="space-y-2"><Label htmlFor="pregnancy-cause">Eventuell årsak</Label><Textarea id="pregnancy-cause" maxLength={4000} value={value.cause} onChange={e => change({ cause: e.target.value })} /></div>
    <div className="space-y-2"><Label htmlFor="pregnancy-vet">Veterinæroppfølging / epikrise</Label><Textarea id="pregnancy-vet" maxLength={8000} value={value.veterinaryNotes} onChange={e => change({ veterinaryNotes: e.target.value })} /></div>
    <PrivacyHint shared />
  </section>;
}