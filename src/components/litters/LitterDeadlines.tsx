import { useEffect, useState } from 'react';
import { Calendar, Check, Clock, AlertTriangle, Pencil, RotateCcw, ClipboardCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format, differenceInDays, startOfDay, parseISO, isValid } from 'date-fns';
import { nb } from 'date-fns/locale';
import { toast } from 'sonner';
import { useUpdateLitterNew } from '@/hooks/useLittersNew';
import {
  HANDOVER_CHECKLIST,
  ResolvedMilestone,
  dateFromWeeks,
  parseBirthDate,
  resolveMilestones,
  toIsoDate,
  weeksAfterBirth,
} from '@/lib/litterSchedule';

interface LitterDeadlinesProps {
  litterId: string;
  birthDate: string;
  deadlineDates?: Record<string, string>;
  handoverChecklist?: Record<string, boolean>;
}

type Status = 'done' | 'current' | 'upcoming';

function getStatus(date: Date, today: Date): Status {
  const diff = differenceInDays(date, today);
  if (diff < -3) return 'done';
  if (diff <= 7) return 'current';
  return 'upcoming';
}

const statusStyles: Record<Status, string> = {
  done: 'bg-muted/50 text-muted-foreground',
  current: 'bg-primary/10 border-primary/30',
  upcoming: '',
};

function relative(diff: number) {
  if (diff === 0) return 'I dag';
  if (diff === 1) return 'I morgen';
  if (diff < 0) return `${Math.abs(diff)}d siden`;
  return `om ${diff}d`;
}

function EditDatePopover({
  milestone,
  birthDate,
  onSave,
  onReset,
  saving,
}: {
  milestone: ResolvedMilestone;
  birthDate: string;
  onSave: (date: Date) => void;
  onReset: () => void;
  saving: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [dateStr, setDateStr] = useState(toIsoDate(milestone.date));
  const [weeksStr, setWeeksStr] = useState(String(weeksAfterBirth(birthDate, milestone.date)));

  useEffect(() => {
    if (open) {
      setDateStr(toIsoDate(milestone.date));
      setWeeksStr(String(weeksAfterBirth(birthDate, milestone.date)));
    }
  }, [open, milestone.date, birthDate]);

  const onDateChange = (v: string) => {
    setDateStr(v);
    const d = parseISO(v);
    if (isValid(d)) setWeeksStr(String(weeksAfterBirth(birthDate, d)));
  };
  const onWeeksChange = (v: string) => {
    setWeeksStr(v);
    const w = parseFloat(v.replace(',', '.'));
    if (!isNaN(w)) setDateStr(toIsoDate(dateFromWeeks(birthDate, w)));
  };

  const parsed = parseISO(dateStr);
  const canSave = isValid(parsed);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded px-1 -mx-1 py-0.5 hover:bg-primary/10 text-left"
          aria-label={`Endre dato for ${milestone.task}`}
        >
          <span className={milestone.overridden ? 'font-medium text-primary' : ''}>
            {format(milestone.date, 'd. MMM', { locale: nb })}
          </span>
          <Pencil className="h-3 w-3 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 pointer-events-auto" align="start">
        <div className="space-y-3">
          <p className="text-sm font-medium leading-snug">{milestone.task}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor={`w-${milestone.id}`} className="text-xs">Uker gammel</Label>
              <Input
                id={`w-${milestone.id}`}
                inputMode="decimal"
                value={weeksStr}
                onChange={(e) => onWeeksChange(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`d-${milestone.id}`} className="text-xs">Dato</Label>
              <Input
                id={`d-${milestone.id}`}
                type="date"
                value={dateStr}
                onChange={(e) => onDateChange(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            {milestone.overridden ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => { onReset(); setOpen(false); }}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Standard
              </Button>
            ) : <span />}
            <Button
              type="button"
              size="sm"
              disabled={!canSave || saving}
              onClick={() => { onSave(startOfDay(parsed)); setOpen(false); }}
            >
              Lagre
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function LitterDeadlines({ litterId, birthDate, deadlineDates = {}, handoverChecklist = {} }: LitterDeadlinesProps) {
  const updateLitter = useUpdateLitterNew();
  const birth = parseBirthDate(birthDate);
  const today = startOfDay(new Date());
  const daysOld = differenceInDays(today, birth);

  const [checklist, setChecklist] = useState<Record<string, boolean>>(handoverChecklist);
  useEffect(() => setChecklist(handoverChecklist), [handoverChecklist]);

  const milestones = resolveMilestones(birthDate, deadlineDates);
  const categories = [...new Set(milestones.map((m) => m.category))];

  const saveDates = (next: Record<string, string>) => {
    updateLitter.mutate(
      { id: litterId, deadlineDates: next },
      { onError: () => toast.error('Kunne ikke lagre datoen') },
    );
  };
  const setDate = (id: string, date: Date) => saveDates({ ...deadlineDates, [id]: toIsoDate(date) });
  const resetDate = (id: string) => {
    const next = { ...deadlineDates };
    delete next[id];
    saveDates(next);
  };

  const toggleChecklist = (id: string, done: boolean) => {
    const next = { ...checklist, [id]: done };
    setChecklist(next);
    updateLitter.mutate(
      { id: litterId, handoverChecklist: next },
      {
        onError: () => {
          setChecklist(checklist);
          toast.error('Kunne ikke lagre avhukingen');
        },
      },
    );
  };

  const doneCount = HANDOVER_CHECKLIST.filter((i) => checklist[i.id]).length;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Kattungene er {daysOld} dager ({Math.floor(daysOld / 7)} uker) gamle. Trykk på en dato for å endre den.
      </p>

      {categories.map((category) => (
        <div key={category} className="space-y-3">
          <h3 className="font-semibold text-sm text-primary flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {category}
          </h3>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {milestones.filter((m) => m.category === category).map((m) => {
                  const status = getStatus(m.date, today);
                  const diff = differenceInDays(m.date, today);
                  return (
                    <tr key={m.id} className={`border-b last:border-b-0 ${statusStyles[status]}`}>
                      <td className="p-3 w-32 whitespace-nowrap align-top">
                        <div className="flex items-center gap-1.5">
                          {status === 'done' && <Check className="h-3 w-3 text-green-600 shrink-0" />}
                          {status === 'current' && <Clock className="h-3 w-3 text-primary shrink-0" />}
                          <EditDatePopover
                            milestone={m}
                            birthDate={birthDate}
                            saving={updateLitter.isPending}
                            onSave={(d) => setDate(m.id, d)}
                            onReset={() => resetDate(m.id)}
                          />
                        </div>
                      </td>
                      <td className="p-3">
                        {m.task}
                        {m.warning && (
                          <span className="mt-1 flex items-center gap-1 text-xs text-destructive">
                            <AlertTriangle className="h-3 w-3" />
                            {m.warning}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap align-top">
                        {m.type === 'deadline' && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            <span className="hidden sm:inline">Frist</span>
                          </Badge>
                        )}
                        {status === 'current' && m.type !== 'deadline' && (
                          <span className="text-xs text-primary font-medium">{relative(diff)}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <div className="space-y-3">
        <h3 className="font-semibold text-sm text-primary flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4" />
          Sjekkliste ved overlevering
          <span className="text-xs font-normal text-muted-foreground">({doneCount}/{HANDOVER_CHECKLIST.length})</span>
        </h3>
        <div className="border rounded-lg divide-y">
          {HANDOVER_CHECKLIST.map((item) => (
            <div key={item.id} className="flex items-center gap-3 p-3 text-sm">
              <Checkbox
                id={`handover-${item.id}`}
                checked={!!checklist[item.id]}
                onCheckedChange={(v) => toggleChecklist(item.id, v === true)}
              />
              <label
                htmlFor={`handover-${item.id}`}
                className={`flex-1 cursor-pointer ${checklist[item.id] ? 'line-through text-muted-foreground' : ''}`}
              >
                {item.label}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
