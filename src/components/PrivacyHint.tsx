import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Short reminder shown wherever a breeder types free text: sensitive personal
 * information must not be entered. The full explanation lives on /personvern.
 */
export function PrivacyHint({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 text-xs leading-relaxed text-muted-foreground', className)}>
      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Ikke skriv inn sensitive opplysninger, for eksempel helseopplysninger om personer, fødselsnummer eller
        kontonummer.{' '}
        <Link to="/personvern" className="underline hover:text-foreground">
          Les mer om personvern
        </Link>
        .
      </span>
    </p>
  );
}
