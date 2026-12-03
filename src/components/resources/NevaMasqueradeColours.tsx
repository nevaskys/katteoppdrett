import { Badge } from '@/components/ui/badge';

const SEAL = '#3b2a20';
const BLUE = '#7d8a96';
const RED = '#d4652f';
const CREME = '#f0d2b0';

const approvedColours = [
  { name: 'Brun (seal)', background: SEAL, description: 'Grunnfargen. Kalles også seal.' },
  { name: 'Blå', background: BLUE, description: 'Fortynnet (diluert) brun – ser grå ut.' },
  { name: 'Rød', background: RED, description: 'Ser oransje ut.' },
  { name: 'Creme', background: CREME, description: 'Fortynnet (diluert) rød.' },
  {
    name: 'Brunskilpadde',
    background: `linear-gradient(90deg, ${SEAL} 50%, ${RED} 50%)`,
    description: 'Både brun og rød.',
  },
  {
    name: 'Blåskilpadde',
    background: `linear-gradient(90deg, ${BLUE} 50%, ${CREME} 50%)`,
    description: 'Fortynnet skilpadde – både blå og creme.',
  },
];

const maskTypes = [
  { name: 'Non-agouti (solid) maske', description: 'Masken er helfarget, uten mønster.' },
  { name: 'Agouti maske', description: 'Masken har mønster.' },
];

const explanations = [
  {
    title: 'Brun og blå',
    text: 'Brun kalles også for seal. Er fargen diluert (fortynnet), blir den blå – det vil si grå farge.',
  },
  {
    title: 'Rød og creme',
    text: 'Rød ser oransje ut. Er fargen diluert (fortynnet), blir den creme. Det er som oftest hannkatter som får disse fargene, men har begge foreldrene rød/creme, kan også hunnkatter få dem.',
  },
  {
    title: 'Skilpadde',
    text: 'Katten har både rød og brun farge. Brunskilpadde er brun og rød. Blåskilpadde er den diluerte (fortynnede) varianten, da er katten blå og creme. Det er omtrent alltid bare hunnkatter som blir skilpadde. Blir en hannkatt skilpadde, har han fått ett fargekromosom for mye.',
  },
  {
    title: 'Slik arves fargen',
    text: 'Fargene sitter på kjønnskromosomene hos katter. Hannkatter arver kun kjønnskromosomet hos far, og arver derfor farge fra mor.',
  },
  {
    title: 'Med hvitt',
    text: 'Alle fargevariantene kan også være med hvitt. Det hvite kan være på potene, som en flekk i ansiktet eller på halen, eller som en hvit trekant i masken.',
  },
];

const showGroups = [
  { group: 1, colours: 'Sort/brun/blå solid', white: false },
  { group: 2, colours: 'Sort/brun/blå solid', white: true },
  { group: 3, colours: 'Sort/brun/blå agouti', white: false },
  { group: 4, colours: 'Sort/brun/blå agouti', white: true },
  { group: 5, colours: 'Rød/creme/brunskilpadde/blåskilpadde', white: false },
  { group: 6, colours: 'Rød/creme/brunskilpadde/blåskilpadde', white: true },
];

export function NevaMasqueradeColours({ search = '' }: { search?: string }) {
  const term = search.trim().toLowerCase();
  const colours = term
    ? approvedColours.filter(c => `${c.name} ${c.description}`.toLowerCase().includes(term))
    : approvedColours;

  return (
    <div className="space-y-5">
      <div className="bg-muted/50 rounded-lg p-4 space-y-1">
        <h4 className="font-medium text-sm">Neva Masquerade er colorpointed</h4>
        <p className="text-xs text-muted-foreground">
          Kroppen har lys bunnfarge, og fargen er bare på ansiktet, ørene, halen og potene.
          Maskefargen kan enten være non-agouti (solid) eller agouti.
        </p>
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-sm">Maske</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {maskTypes.map(mask => (
            <div key={mask.name} className="p-3 border rounded-lg space-y-1">
              <p className="font-medium text-sm">{mask.name}</p>
              <p className="text-xs text-muted-foreground">{mask.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-sm">Godkjente farger</h4>
        <p className="text-xs text-muted-foreground">
          Alle fargene finnes både som non-agouti (solid) og agouti, og kan også være med sølv og golden.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {colours.map(colour => (
            <div key={colour.name} className="flex items-center gap-3 p-2 border rounded-lg">
              <div
                className="w-8 h-8 rounded-full border shadow-sm flex-shrink-0"
                style={{ background: colour.background }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{colour.name}</p>
                <p className="text-xs text-muted-foreground">{colour.description}</p>
              </div>
            </div>
          ))}
        </div>
        {colours.length === 0 && (
          <p className="text-xs text-muted-foreground">Ingen godkjente farger passer søket.</p>
        )}
      </div>

      <div className="grid gap-3">
        {explanations.map(item => (
          <div key={item.title} className="p-3 border rounded-lg space-y-1">
            <p className="font-medium text-sm">{item.title}</p>
            <p className="text-xs text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-sm">Fargegrupper på utstilling</h4>
        <p className="text-xs text-muted-foreground">
          Fra 1.1.2025 konkurrerer NEM i 6 fargegrupper. Alle gruppene gjelder med eller uten
          silver/smoke/golden.
        </p>
        <div className="grid gap-2">
          {showGroups.map(item => (
            <div key={item.group} className="flex items-center gap-3 p-3 border rounded-lg">
              <Badge variant="outline" className="font-mono flex-shrink-0">Gr. {item.group}</Badge>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{item.colours}</p>
                <p className="text-xs text-muted-foreground">{item.white ? 'Med hvitt' : 'Uten hvitt'}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
