import crown from '@/assets/breedingboard-nav-crown.png.asset.json';
import economy from '@/assets/breedingboard-nav-economy.png.asset.json';
import litters from '@/assets/breedingboard-nav-litters.png.asset.json';
import overview from '@/assets/breedingboard-nav-overview.png.asset.json';
import settings from '@/assets/breedingboard-settings-gear.png.asset.json';
import cats from '@/assets/breedingboard-my-cats-heart.png.asset.json';
import mating from '@/assets/breedingboard-mating-cats.png.asset.json';
import { cn } from '@/lib/utils';

type IconProps = { className?: string };

function catIcon(url: string, name: string) {
  return function CategoryCatIcon({ className }: IconProps) {
    return <img src={url} alt="" aria-hidden="true" data-testid={`category-cat-${name}`} className={cn('h-10 w-10 shrink-0 object-contain', className)} />;
  };
}

export const ResultsCatIcon = catIcon(crown.url, 'results');
export const EconomyCatIcon = catIcon(economy.url, 'economy');
export const LittersCatIcon = catIcon(litters.url, 'litters');
export const OverviewCatIcon = catIcon(overview.url, 'overview');
export const SettingsCatIcon = catIcon(settings.url, 'settings');
export const CatsCategoryIcon = catIcon(cats.url, 'cats');
export const MatingCatIcon = catIcon(mating.url, 'mating');