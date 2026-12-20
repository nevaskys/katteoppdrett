import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { COLOR_CODES, colorCodeOf } from '@/lib/kittenColor';
import { cn } from '@/lib/utils';

/** Small dot in the colour code's true colour; codes without a fixed colour get a dashed ring. */
export function ColorCodeDot({ value, className }: { value?: string | null; className?: string }) {
  const code = colorCodeOf(value);
  const fill = code ? ('swatch' in code ? code.swatch : code.hex) : null;
  return (
    <span
      aria-hidden
      className={cn('inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-foreground/30', !fill && 'border-dashed', className)}
      style={fill ? { backgroundColor: fill } : undefined}
    />
  );
}

export function ColorCodeSelect({ value, onChange, id, className, label = 'Fargekode' }: {
  value: string | null;
  onChange: (value: string | null) => void;
  id?: string;
  className?: string;
  label?: string;
}) {
  return (
    <Select value={value || 'none'} onValueChange={(v) => onChange(v === 'none' ? null : v)}>
      <SelectTrigger id={id} aria-label={label} className={className}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Ikke valgt</SelectItem>
        {COLOR_CODES.map((code) => (
          <SelectItem key={code.value} value={code.value}>
            <span className="flex items-center gap-2"><ColorCodeDot value={code.value} />{code.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
