import { Calendar, AlertTriangle, Check, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const deadlines = [
  {
    category: 'Før fødsel',
    items: [
      { week: 'Uke 3-4', task: 'Ultralyd for å bekrefte drektighet', type: 'optional' },
      { week: 'Uke 6-7', task: 'Røntgen for å telle kattunger', type: 'optional' },
      { week: 'Uke 7', task: 'Fødekasse klar', type: 'required' },
      { week: 'Uke 8', task: 'Alt fødselsutstyr klart', type: 'required' },
      { week: 'Dag 60', task: 'Start tett overvåkning', type: 'required' },
    ],
  },
  {
    category: 'Etter fødsel',
    items: [
      { week: 'Dag 1', task: 'Veiing og registrering av alle kattunger', type: 'required' },
      { week: 'Uke 1-8', task: 'Daglig veiing av kattunger', type: 'required' },
      { week: 'Uke 3+', task: 'Vurder ormebehandling – rådfør deg med veterinær om du er usikker', type: 'optional' },
    ],
  },
  {
    category: 'Veterinær',
    items: [
      { week: 'Uke 9-11', task: '1. veterinærbesøk: første vaksine', type: 'required' },
      { week: '3-4 uker etter', task: '2. veterinærbesøk: andre vaksine, ID-chip og helseattest', type: 'required' },
    ],
  },
  {
    category: 'Registrering (NRR)',
    items: [
      { week: 'Innen 12 uker', task: 'Registrere kullet hos NRR', type: 'deadline' },
      { week: 'Før levering', task: 'Stamtavler bestilt/mottatt', type: 'required' },
    ],
  },
  {
    category: 'Levering',
    items: [
      { week: 'Før levering', task: 'Vurder ormebehandling – rådfør deg med veterinær', type: 'optional' },
      { week: 'Uke 14', task: 'Levering', type: 'required' },
    ],
  },
  {
    category: 'Sjekkliste ved overlevering',
    items: [
      { week: 'Ved levering', task: 'Kjøpekontrakt signert', type: 'required' },
      { week: 'Ved levering', task: 'Helseattest, vaksinasjonskort, stamtavle, fôrprøve', type: 'required' },
      { week: 'Ved levering', task: 'Eierskifte registrert', type: 'required' },
    ],
  },
];

const typeStyles = {
  required: { variant: 'default' as const },
  optional: { variant: 'secondary' as const },
  deadline: { label: 'Frist', variant: 'destructive' as const, icon: AlertTriangle },
};

export function ImportantDeadlines() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Oversikt over viktige milepæler og frister fra drektighet til levering.
      </p>

      {deadlines.map(category => (
        <div key={category.category} className="space-y-3">
          <h3 className="font-semibold text-sm text-primary flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {category.category}
          </h3>

          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {category.items.map((item, i) => {
                  const style = typeStyles[item.type];
                  const showBadge = item.type === 'deadline';
                  return (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="p-3 w-24 text-muted-foreground whitespace-nowrap">
                        {item.week}
                      </td>
                      <td className="p-3">{item.task}</td>
                      <td className="p-3 text-right">
                        {showBadge && (
                          <Badge variant={style.variant} className="gap-1">
                            {'icon' in style && <style.icon className="h-3 w-3" />}
                            <span className="hidden sm:inline">{style.label}</span>
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

    </div>
  );
}
