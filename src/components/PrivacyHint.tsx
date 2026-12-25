import { useFosterAccess } from '@/hooks/useFosterAccess';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFosterShares } from '@/hooks/useFoster';

/** Shown at note fields on things a foster home can read, once the breeder shares a cat. */
function FosterNoteHint() {
  const { data: shares = [] } = useFosterShares();
  const { isFoster } = useFosterAccess();
  if (isFoster) {
    return (
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Users className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Det du skriver her kan leses av oppdretteren.</span>
      </p>
    );
  }
  if (!shares.length) return null;
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
      <Users className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Notater på katter og kull du har delt, kan leses av fôrverten. Ikke skriv personopplysninger om kjøpere her.</span>
    </p>
  );
}

/**
 * Short reminder shown wherever a breeder types free text: sensitive personal
 * information must not be entered. The full explanation lives on /personvern.
 * `shared` adds the reminder that a foster home may read the note.
 */
export function PrivacyHint({ className, shared = false }: { className?: string; shared?: boolean }) {
  return (
    <div className={cn('space-y-1', className)}>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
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
      {shared && <FosterNoteHint />}
    </div>
  );
}
