import { Link } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { INSURANCE_TASK_KINDS } from '@/lib/insurance';
import type { Task } from '@/types';

export const isInsuranceTask = (task: Task) => !!task.insurancePolicyId || INSURANCE_TASK_KINDS.includes(task.autoKind ?? '');
export const insuranceTaskLink = (task: Task) =>
  task.litterId ? `/litters/${task.litterId}#forsikring` : task.catId ? `/cats/${task.catId}#forsikring` : '/insurance';

/** Insurance reminders that are due within `days` (or overdue), soonest first. */
export function dueInsuranceTasks(tasks: Task[], days: number | null) {
  const limit = days === null ? null : format(addDays(new Date(), days), 'yyyy-MM-dd');
  return tasks
    .filter((task) => task.status === 'pending' && isInsuranceTask(task) && task.dueDate && (limit === null || task.dueDate <= limit))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function InsuranceReminderList({ tasks }: { tasks: Task[] }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  return (
    <ul className="space-y-1">
      {tasks.map((task) => (
        <li key={task.id}>
          <Link to={insuranceTaskLink(task)} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm hover:bg-muted/50" data-testid="insurance-reminder">
            <span className="min-w-0 break-words">{task.title}</span>
            <span className={`shrink-0 text-xs ${task.dueDate < today ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
              {task.dueDate < today ? 'Forfalt ' : ''}{new Date(`${task.dueDate}T12:00:00`).toLocaleDateString('nb-NO')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Oversikt: the way into insurance, with the reminders for the next 30 days. */
export function InsuranceNotice({ tasks }: { tasks: Task[] }) {
  const due = dueInsuranceTasks(tasks, 30);
  return (
    <section className="stat-card space-y-2" aria-label="Forsikring">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="h-5 w-5 text-muted-foreground" />Forsikring</h2>
        <Button asChild variant="ghost" size="sm"><Link to="/insurance">Åpne forsikring</Link></Button>
      </div>
      {due.length === 0
        ? <p className="text-sm text-muted-foreground">Ingen forsikringspåminnelser de neste 30 dagene.</p>
        : <InsuranceReminderList tasks={due.slice(0, 5)} />}
      {due.length > 5 && <p className="text-xs text-muted-foreground">+ {due.length - 5} til i Forsikring</p>}
    </section>
  );
}
