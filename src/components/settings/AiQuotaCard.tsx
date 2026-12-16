import { useState } from 'react';
import { ScanText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  type BreederQuota,
  useBreederQuotas,
  useMyAiQuota,
  useRequestMoreReadings,
  useSetBreederQuota,
} from '@/hooks/useAiQuota';

function BreederRow({ breeder }: { breeder: BreederQuota }) {
  const [limit, setLimit] = useState(String(breeder.monthlyLimit));
  const save = useSetBreederQuota();
  const value = Number(limit);
  const valid = limit.trim() !== '' && Number.isInteger(value) && value >= 0;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 break-all text-sm font-medium">{breeder.email}</span>
        {breeder.requestedAt && <Badge variant="secondary">Har bedt om flere</Badge>}
      </div>
      {breeder.catteryName && <p className="text-xs text-muted-foreground">{breeder.catteryName}</p>}
      <p className="text-sm text-muted-foreground">
        Brukt {breeder.used} av {breeder.monthlyLimit} denne måneden
      </p>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          className="w-24"
          aria-label={`Bildelesinger per måned for ${breeder.email}`}
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
        <span className="text-sm text-muted-foreground">per måned</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="ml-auto"
          disabled={!valid || save.isPending || (value === breeder.monthlyLimit && !breeder.requestedAt)}
          onClick={() =>
            save.mutate(
              { userId: breeder.userId, limit: value },
              {
                onSuccess: () => toast.success('Kvoten er oppdatert'),
                onError: () => toast.error('Kunne ikke oppdatere kvoten'),
              },
            )
          }
        >
          Lagre
        </Button>
      </div>
    </div>
  );
}

/** Photo readings this month, with a way to ask for more; the administrator sets each breeder's allowance. */
export function AiQuotaCard({ isAdmin }: { isAdmin: boolean }) {
  const { data: quota, isLoading } = useMyAiQuota();
  const request = useRequestMoreReadings();
  const { data: breeders = [] } = useBreederQuotas(isAdmin);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScanText className="h-5 w-5" />
          Bildelesing
        </CardTitle>
        <CardDescription>
          Når appen leser et bilde for deg, for eksempel en stamtavle eller et vektnotat, bruker du én bildelesing.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !quota ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : quota.unlimited ? (
          <p className="text-sm">Du har brukt {quota.used} bildelesinger denne måneden. Du har ingen grense.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">
              Brukt <strong>{quota.used}</strong> av <strong>{quota.monthlyLimit}</strong> denne måneden
            </p>
            <Progress value={quota.monthlyLimit ? Math.min(100, (quota.used / quota.monthlyLimit) * 100) : 100} />
            {quota.requestedAt ? (
              <p className="text-sm text-muted-foreground">Du har bedt om flere. Du får beskjed når det er ordnet.</p>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={request.isPending}
                onClick={() =>
                  request.mutate(undefined, {
                    onSuccess: () => toast.success('Forespørselen er sendt'),
                    onError: () => toast.error('Kunne ikke sende forespørselen'),
                  })
                }
              >
                Be om flere
              </Button>
            )}
          </div>
        )}

        {isAdmin && (
          <div className="space-y-2 border-t pt-4">
            <h4 className="text-sm font-medium">Oppdrettere</h4>
            {breeders.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ingen andre oppdrettere ennå.</p>
            ) : (
              breeders.map((b) => <BreederRow key={`${b.userId}-${b.monthlyLimit}`} breeder={b} />)
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
