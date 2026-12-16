import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';

export type FeatureKey = 'cats' | 'kittens' | 'economy' | 'shows';

const EXAMPLE_NOTE = 'Dette er et eksempel med pådiktede navn og tall. Ingen ekte katter er brukt.';

function Row({ title, meta, right }: { title: string; meta?: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{title}</p>
        {meta && <p className="truncate text-xs text-muted-foreground">{meta}</p>}
      </div>
      {right}
    </div>
  );
}

function CatsPreview() {
  return (
    <div className="space-y-2">
      <Row
        title="Syrinhagens Nova"
        meta="Neva Masquerade · 3 år · hunn"
        right={<Badge variant="secondary">Avl</Badge>}
      />
      <Row
        title="Syrinhagens Balder"
        meta="Sibirkatt · 4 år · hann"
        right={<Badge variant="secondary">Avl</Badge>}
      />
      <Row title="Syrinhagens Luna" meta="Neva Masquerade · 1 år · hunn" right={<Badge>Ledig</Badge>} />
      <Row title="Syrinhagens Tømreren" meta="Sibirkatt · 8 måneder · hann" />
    </div>
  );
}

function KittensPreview() {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card p-3">
        <p className="text-sm font-medium">Kull A — født 12. oktober</p>
        <p className="text-xs text-muted-foreground">Uke 6 · 3 kattunger</p>
        <div className="mt-2 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Neste frist: veterinær, uke 9</span>
            <span>6 av 9 uker</span>
          </div>
          <Progress value={66} className="h-2" />
        </div>
      </div>
      <Row title="Nova" meta="I dag 620 g" right={<Badge variant="secondary">Ledig</Badge>} />
      <Row title="Balder" meta="I dag 645 g" right={<Badge variant="secondary">Reservert</Badge>} />
      <Row title="Tømreren" meta="I dag 610 g" right={<Badge variant="secondary">Solgt</Badge>} />
    </div>
  );
}

function EconomyPreview() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground">Inntekter</p>
          <p className="text-sm font-semibold">24 000 kr</p>
        </div>
        <div className="rounded-lg border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground">Utgifter</p>
          <p className="text-sm font-semibold">8 400 kr</p>
        </div>
        <div className="rounded-lg border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground">Til overskudd</p>
          <p className="text-sm font-semibold">15 600 kr</p>
        </div>
      </div>
      <Row title="Veterinær og vaksinering" meta="Kull A · 4. desember" right={<span className="text-sm">−1 800 kr</span>} />
      <Row title="Fôr og strat" meta="Kull A · 1. desember" right={<span className="text-sm">−640 kr</span>} />
      <Row title="Kattunge solgt" meta="Kull A · 20. november" right={<span className="text-sm">+8 000 kr</span>} />
      <p className="text-xs text-muted-foreground">Kvitteringer lastes opp på den enkelte utgiften.</p>
    </div>
  );
}

function ShowsPreview() {
  return (
    <div className="space-y-2">
      <Row
        title="Syrinhagens Nova"
        meta="Norsk Velferds Kattutstilling · dommer K. Nordli"
        right={<Badge>1. plass med certifikat</Badge>}
      />
      <Row
        title="Syrinhagens Balder"
        meta="Norsk Velferds Kattutstilling · dommer K. Nordli"
        right={<Badge variant="secondary">2. plass</Badge>}
      />
      <Row
        title="Syrinhagens Luna"
        meta="Nordisk Rasekatt · dommer A. Strand"
        right={<Badge variant="secondary">3. plass</Badge>}
      />
      <p className="text-xs text-muted-foreground">Resultatene samles per katt, per dommer og per utstilling.</p>
    </div>
  );
}

const PREVIEWS: Record<FeatureKey, { title: string; body: () => ReactNode }> = {
  cats: { title: 'Kattene dine', body: CatsPreview },
  kittens: { title: 'Kull og kattunger', body: KittensPreview },
  economy: { title: 'Økonomi', body: EconomyPreview },
  shows: { title: 'Utstillinger', body: ShowsPreview },
};

/** Shows a visitor what one part of the app looks like, using made-up names and numbers. */
export function FeaturePreviewDialog({
  feature,
  onClose,
}: {
  feature: FeatureKey | null;
  onClose: () => void;
}) {
  const preview = feature ? PREVIEWS[feature] : null;

  return (
    <Dialog open={!!preview} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        {preview && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {preview.title}
                <Badge variant="outline">Eksempel</Badge>
              </DialogTitle>
              <DialogDescription>{EXAMPLE_NOTE}</DialogDescription>
            </DialogHeader>
            <preview.body />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
