import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/Layout';
import Dashboard from './Dashboard';
import Landing from './Landing';

/** The front address: the public front page for visitors, the overview for signed-in breeders. */
export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!user) return <Landing />;
  return (
    <Layout>
      <Dashboard />
    </Layout>
  );
}
