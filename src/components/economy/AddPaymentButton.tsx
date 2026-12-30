import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CostEntryDialog } from './CostEntryDialog';

/** Opens a new economy entry already linked to the litter. */
export function AddPaymentButton({ litterId }: { litterId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-2" /> Legg til betaling
      </Button>
      {open && <CostEntryDialog litterId={litterId} onClose={() => setOpen(false)} />}
    </>
  );
}
