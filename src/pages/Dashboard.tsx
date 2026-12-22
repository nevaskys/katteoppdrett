import { InsuranceNotice, insuranceTaskLink, isInsuranceTask } from '@/components/insurance/InsuranceNotice';
import { WeightWarningNotice } from '@/components/WeightWarningNotice';
import { FosterActivityNotice } from '@/components/FosterActivityNotice';
import { useKittenDeaths } from '@/hooks/useKittenDeaths';
import { kittenCountLabel } from '@/lib/kittenCounts';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckSquare, Plus, Loader2 } from 'lucide-react';
import { CatsCategoryIcon, OverviewCatIcon, LittersCatIcon, ResultsCatIcon } from '@/components/CategoryCatIcons';
import { ResourcesSection } from '@/components/resources/ResourcesSection';
import { useCats } from '@/hooks/useCats';
import { useLittersGrouped } from '@/hooks/useLittersNew';
import { useTasks } from '@/hooks/useTasks';
import { useJudgingResults } from '@/hooks/useJudgingResults';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LitterStatusBadge } from '@/components/litters/LitterStatusBadge';
import { usePossibleMatings } from '@/hooks/usePossibleMatings';
import { matingEstimates, matingPartnerName, possibleLitterMatings } from '@/lib/matingLog';
import { parseISO } from 'date-fns';

export default function Dashboard() {
  const { data: deaths, isError: deathsError } = useKittenDeaths();
  const { t } = useTranslation();
  const [birthGuideNotes, setBirthGuideNotes] = useState('');
  const [birthGuideChecklist, setBirthGuideChecklist] = useState<Record<string, boolean>>({});
  const [vetPhone, setVetPhone] = useState('');
  
  const { data: cats = [], isLoading: catsLoading } = useCats();
  const { data: littersGrouped, isLoading: littersLoading } = useLittersGrouped();
  const { data: tasks = [], isLoading: tasksLoading } = useTasks();
  const { data: judgingResults = [], isLoading: judgingResultsLoading } = useJudgingResults();
  const { data: matingRows = [], isLoading: matingsLoading, isError: matingsError } = usePossibleMatings();
  
  const isLoading = catsLoading || littersLoading || tasksLoading || judgingResultsLoading;
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const activeLitters = littersGrouped?.active || [];
  const pendingLitters = littersGrouped?.pending || [];
  const plannedLitters = littersGrouped?.planned || [];
  const allLitters = littersGrouped?.all || [];
  const possibleMatings = possibleLitterMatings(matingRows, cats, allLitters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const stats = [
    { label: t('cats.title'), value: cats.length, icon: CatsCategoryIcon, href: '/cats', color: 'text-primary', catIcon: true },
    { label: t('litters.title'), value: allLitters.length, icon: LittersCatIcon, href: '/litters', color: 'text-accent-foreground', catIcon: true },
    { label: t('dashboard.activeLitters'), value: activeLitters.length, icon: LittersCatIcon, href: '/litters', color: 'text-green-500', catIcon: true },
    { label: t('results.title'), value: judgingResults.length, icon: ResultsCatIcon, href: '/judging-results', color: 'text-amber-500', catIcon: true },
    { label: t('dashboard.upcomingTasks'), value: pendingTasks.length, icon: CheckSquare, href: '/tasks', color: 'text-destructive' },
  ];

  // Combine active + pending litters for display
  const currentLitters = [...activeLitters, ...pendingLitters].slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="page-header flex items-center justify-between">
        <h1 className="page-title flex items-center gap-3"><OverviewCatIcon className="h-14 w-14" />{t('dashboard.title')}</h1>
      </div>

      <FosterActivityNotice />
      <WeightWarningNotice litters={activeLitters} />
      <InsuranceNotice tasks={tasks} />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} to={stat.href} className="stat-card hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <Icon className={`${stat.catIcon ? 'h-10 w-10' : 'h-5 w-5'} ${stat.color}`} />
                <span className="stat-value">{stat.value}</span>
              </div>
              <p className="stat-label">{stat.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Kull-oversikt */}
      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <LittersCatIcon className="h-10 w-10" />
            {t('dashboard.litterOverview')}
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/litters">{t('dashboard.viewAllLitters')}</Link>
          </Button>
        </div>
        
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <span className="text-sm font-medium text-green-700">{activeLitters.length} {t('litters.status.active').toLowerCase()}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 rounded-full">
            <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
            <span className="text-sm font-medium text-amber-700">{matingsLoading || matingsError ? '–' : pendingLitters.length + possibleMatings.length} {t('litters.status.pending').toLowerCase()}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            <span className="text-sm font-medium text-blue-700">{plannedLitters.length} {t('litters.status.planned').toLowerCase()}</span>
          </div>
        </div>

        {matingsLoading && <p role="status" className="text-sm text-muted-foreground mb-3">Henter ventende parringer …</p>}
        {matingsError && <p role="alert" className="text-sm text-destructive mb-3">Kunne ikke hente ventende parringer. Prøv å åpne Oversikt på nytt.</p>}
        {currentLitters.length === 0 && possibleMatings.length === 0 && !matingsLoading && !matingsError ? (
          <div className="text-center py-6">
            <LittersCatIcon className="h-16 w-16 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">{t('dashboard.noCurrentLitters')}</p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to="/litters/new"><Plus className="h-3 w-3 mr-1" /> {t('litters.addLitter')}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {possibleMatings.map(({ row, motherId }) => {
              const estimate = matingEstimates(row.mating_date, row.result);
              return (
                <Link key={`mating-${row.id}`} to={`/cats/${motherId}`}
                  className="block min-h-11 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  data-testid="pending-mating">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium break-words">{cats.find((cat) => cat.id === motherId)?.name}</span>
                    <LitterStatusBadge status="pending" />
                    {row.result === 'pregnant' && <Badge>Drektig</Badge>}
                  </div>
                  <p className="text-sm break-words">× {matingPartnerName(row, motherId) || 'Ukjent partner'}</p>
                  <p className="text-sm text-muted-foreground">{row.mating_date ? `Paret ${parseISO(row.mating_date).toLocaleDateString('nb-NO')}` : 'Paringsdato ikke registrert'}</p>
                  {estimate && <p className="text-sm text-muted-foreground">Estimert fødsel {parseISO(estimate.birth).toLocaleDateString('nb-NO')}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{row.result === 'pending' ? 'Avventer bekreftelse på drektighet' : 'Drektighet registrert i paringsloggen'} · Åpne paringsloggen</p>
                </Link>
              );
            })}
            {currentLitters.map(litter => (
              <Link
                key={litter.id}
                to={`/litters/${litter.id}`}
                className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium truncate">{litter.name}</span>
                    <LitterStatusBadge status={litter.status as any} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {litter.status === 'active' && litter.birthDate && (
                      <>Født {new Date(litter.birthDate).toLocaleDateString('nb-NO')}</>
                    )}
                    {litter.status === 'pending' && litter.expectedDate && (
                      <>Forventet {new Date(litter.expectedDate).toLocaleDateString('nb-NO')}</>
                    )}
                    {litter.status === 'planned' && t('litters.status.planned')}
                    {litter.kittenCount !== null && litter.kittenCount > 0 && (
                      <> • {deaths && !deathsError ? kittenCountLabel(litter.kittenCount, deaths[litter.id] ?? 0) : '–'} {t('litters.kittens').toLowerCase()}</>
                    )}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Ventende oppgaver */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">{t('dashboard.upcomingTasks')}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/tasks">{t('dashboard.viewAllTasks')}</Link>
            </Button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('dashboard.noUpcomingTasks')}</p>
          ) : (
            <ul className="space-y-2">
              {pendingTasks.slice(0, 5).map(task => (
                <li key={task.id} className="flex items-center gap-2 text-sm">
                  <CheckSquare className="h-4 w-4 text-muted-foreground" />
                  {isInsuranceTask(task)
                    ? <Link to={insuranceTaskLink(task)} className="flex-1 truncate underline-offset-2 hover:underline">{task.title}</Link>
                    : task.catId
                    ? <Link to={`/cats/${task.catId}`} className="flex-1 truncate underline-offset-2 hover:underline">{task.title}</Link>
                    : <span className="flex-1 truncate">{task.title}</span>}
                  <span className="text-xs text-muted-foreground">
                    {new Date(task.dueDate).toLocaleDateString('nb-NO')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Placeholder for balanse */}
        <div className="hidden md:block"></div>
      </div>

      {/* Ressurser-seksjon */}
      <ResourcesSection
        birthGuideNotes={birthGuideNotes}
        birthGuideChecklist={birthGuideChecklist}
        vetPhone={vetPhone}
        onBirthGuideNotesChange={setBirthGuideNotes}
        onBirthGuideChecklistChange={setBirthGuideChecklist}
        onVetPhoneChange={setVetPhone}
      />
    </div>
  );
}
