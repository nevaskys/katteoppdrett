import motherCat from '@/assets/breedingboard-mother-cat.png.asset.json';
import kittens from '@/assets/breedingboard-kittens.png.asset.json';

export default function CatFamilyIllustration({ className = '', testPrefix = 'auth' }: { className?: string; testPrefix?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative aspect-[1503/657] ${className}`}>
      {[{ asset: motherCat, name: 'cat-silhouette', color: 'bg-primary/20' },
        { asset: kittens, name: 'kittens', color: 'bg-[color-mix(in_srgb,hsl(var(--primary))_50%,hsl(var(--background)))]' }].map(({ asset, name, color }) => (
        <div key={name} data-testid={`${testPrefix}-${name}`} className={`absolute inset-0 ${color}`} style={{
          maskImage: `url(${asset.url})`, WebkitMaskImage: `url(${asset.url})`,
          maskSize: 'contain', WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'bottom', WebkitMaskPosition: 'bottom',
        }} />
      ))}
    </div>
  );
}