import { Navigate } from 'react-router-dom';
import { useFosterAccount } from '@/hooks/useFoster';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/Layout';
import Dashboard from './Dashboard';
import Landing from './Landing';

/** The front address: the public front page for visitors, the overview for signed-in breeders. */
export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const { isFoster, isLoading: fosterLoading } = useFosterAccount();
  const loading = authLoading || (!!user && fosterLoading);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!user) return <Landing />;
  // A foster home has no overview of its own; it starts at the shared cat.
  if (isFoster) return <Navigate to="/cats" replace />;
  return (
    <Layout>
      <Dashboard />
    </Layout>
  );
}
