import { formatWeighingInterval, formatWeighingMoment, formatWeightChange, type WeightAlert } from '@/lib/kittenWeightAnalysis';
import { cn } from '@/lib/utils';

/** Each warning says what it compares with and how long really passed. */
export function WeightAlertList({ alerts }: { alerts: WeightAlert[] }) {
  return (
    <span className="block space-y-2">
      {alerts.map((alert) => (
        <span key={`${alert.kind}-${alert.weighing.date}-${alert.weighing.time ?? ''}`} className="block break-words">
          <span className={cn('block font-medium', alert.level === 'red' && 'text-destructive', alert.level === 'orange' && 'text-status-contacted')}>{alert.title} · {formatWeighingMoment(alert.weighing)}</span>
          <span className="block">{alert.message}</span>
          {alert.comparison && (
            <span className="block text-xs text-muted-foreground">
              {formatWeightChange(alert.comparison)} fra {formatWeighingMoment(alert.comparison.ref)} · {formatWeighingInterval(alert.comparison, alert.weighing.date)}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
