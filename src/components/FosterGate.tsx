import { useFosterAccess } from '@/hooks/useFosterAccess';
import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { fosterMayOpen } from '@/lib/fosterAccess';

/** Keeps a foster-only account on the shared cat and her litters. */
export function FosterGate({ children }: { children: ReactNode }) {
  const { isFoster, isLoading, hasRecordAccess } = useFosterAccess();
  const { pathname } = useLocation();
  if (isLoading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }
  if (isFoster && !fosterMayOpen(pathname, hasRecordAccess)) return <Navigate to="/cats" replace />;
  return <>{children}</>;
}
