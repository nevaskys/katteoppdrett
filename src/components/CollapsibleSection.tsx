import type { ReactNode, Ref } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  summary?: ReactNode;
  className?: string;
  contentClassName?: string;
  id?: string;
  defaultOpen?: boolean;
  detailsRef?: Ref<HTMLDetailsElement>;
}

/** A quiet, native collapsible section: the title and a short summary stay visible. */
export function CollapsibleSection({ title, children, icon, summary, className, contentClassName = 'pt-4', id, defaultOpen = false, detailsRef }: Props) {
  return (
    <details ref={detailsRef} id={id} open={defaultOpen} className={cn('group', className)} aria-label={title}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md text-left [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="min-w-0 flex-1">
          <span className="text-lg font-semibold">{title}</span>
          {summary && <span className="ml-2 text-sm font-normal text-muted-foreground">{summary}</span>}
        </span>
        <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className={contentClassName}>{children}</div>
    </details>
  );
}
