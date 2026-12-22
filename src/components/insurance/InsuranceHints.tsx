import { EyeOff, Info } from 'lucide-react';
import { INSURANCE_DISCLAIMER } from '@/lib/insurance';

/** The app never speaks for the insurer. */
export function InsuranceDisclaimer() {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{INSURANCE_DISCLAIMER}</span>
    </p>
  );
}

/** Asked before every upload: identifiers are not needed here and must not be stored. */
export function RedactionHint() {
  return (
    <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs leading-relaxed text-amber-900">
      <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Sladd polisenummer, kundenummer, fødselsnummer, adresse og andre personopplysninger før du laster opp.
        BreedingBoard trenger dem ikke, og de skal ikke lagres her.
      </span>
    </p>
  );
}
