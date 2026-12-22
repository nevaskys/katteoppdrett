import { useQueryClient } from '@tanstack/react-query';
import { useFosterAccount } from '@/hooks/useFoster';
import { ReactNode, type ComponentType, useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckSquare, Menu, X, LogOut, Lightbulb, MessageSquarePlus, ShieldCheck } from 'lucide-react';
import { CatsCategoryIcon, ResultsCatIcon, EconomyCatIcon, LittersCatIcon, OverviewCatIcon, SettingsCatIcon, MatingCatIcon } from '@/components/CategoryCatIcons';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { toast } from 'sonner';
import catSilhouette from '@/assets/breedingboard-brand-cat-profile.png.asset.json';

function BrandCat() {
  return (
    <span
      aria-hidden="true"
      data-testid="app-brand-cat"
      className="inline-block h-9 w-12 shrink-0 bg-primary"
      style={{
        maskImage: `url(${catSilhouette.url})`,
        WebkitMaskImage: `url(${catSilhouette.url})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  );
}

interface LayoutProps {
  children: ReactNode;
}

interface NavItem {
  path: string;
  labelKey: string;
  icon: ComponentType<{ className?: string }>;
  catIcon?: boolean;
  iconScale?: string;
  adminOnly?: boolean;
}

const allNavItems: NavItem[] = [
  { path: '/', labelKey: 'nav.dashboard', icon: OverviewCatIcon, catIcon: true },
  { path: '/cats', labelKey: 'nav.cats', icon: CatsCategoryIcon, catIcon: true, iconScale: 'scale-[1.45]' },
  { path: '/litters', labelKey: 'nav.litters', icon: LittersCatIcon, catIcon: true, iconScale: 'scale-[1.65]' },
  { path: '/judging-results', labelKey: 'nav.results', icon: ResultsCatIcon, catIcon: true },
  { path: '/economy', labelKey: 'nav.economy', icon: EconomyCatIcon, catIcon: true },
  { path: '/insurance', labelKey: 'nav.insurance', icon: ShieldCheck },
  { path: '/test-mating', labelKey: 'nav.testMating', icon: MatingCatIcon, catIcon: true, iconScale: 'scale-[1.35]' },
  { path: '/tasks', labelKey: 'nav.tasks', icon: CheckSquare },
  { path: '/ideas', labelKey: 'nav.ideas', icon: Lightbulb, adminOnly: true },
  { path: '/suggestions', labelKey: 'nav.suggestions', icon: MessageSquarePlus },
  { path: '/settings', labelKey: 'nav.settings', icon: SettingsCatIcon, catIcon: true },
];

export function Layout({ children }: LayoutProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { getCatteryDisplayName } = useProfile();
  const { isAdmin } = useIsAdmin();
  const { isFoster } = useFosterAccount();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const catteryName = getCatteryDisplayName();

  const navItems = useMemo(() => {
    // A foster home sees only the shared cat and her litters.
    if (isFoster) return allNavItems.filter(item => item.path === '/cats' || item.path === '/litters');
    return allNavItems.filter(item => !item.adminOnly || isAdmin);
  }, [isAdmin, isFoster]);

  const handleSignOut = async () => {
    await signOut();
    // Nothing from this account may be shown to the next person who signs in here.
    queryClient.clear();
    toast.success(t('auth.logout'));
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <BrandCat />
          {catteryName}
        </h1>
        <Button
          variant="ghost"
          size="icon"
          aria-label={mobileMenuOpen ? 'Lukk meny' : 'Åpne meny'}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 z-40 h-screen w-64 bg-card border-r border-border flex flex-col transition-transform duration-200 ease-in-out",
        "lg:translate-x-0",
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-border hidden lg:block">
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <BrandCat />
            {catteryName}
          </h1>
        </div>
        <nav className="flex-1 p-4 pt-20 lg:pt-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
              (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex min-h-12 items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <span className="flex h-9 w-14 shrink-0 items-center justify-center">
                  <Icon className={cn(item.catIcon ? 'h-9 w-9' : 'h-5 w-5', item.iconScale, isActive && item.path === '/settings' && 'brightness-0 invert')} />
                </span>
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
        
        {user && (
          <div className="p-4 border-t border-border">
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={handleSignOut}
            >
              <LogOut className="h-5 w-5 mr-3" />
              {t('nav.logout')}
            </Button>
          </div>
        )}
      </aside>

      {/* Main content - with left margin for fixed sidebar */}
      <main className="flex-1 min-w-0 lg:ml-64 pt-16 lg:pt-0 min-h-screen flex flex-col">
        <div className="flex-1 p-4 lg:p-8">
          {children}
        </div>
        <footer className="px-4 py-6 text-center text-xs text-muted-foreground">
          © 2026 NevaSky's
        </footer>
      </main>
    </div>
  );
}