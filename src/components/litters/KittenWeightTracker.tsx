import { litterWeightGraph } from '@/lib/litterWeightGraph';
import { Checkbox } from '@/components/ui/checkbox';
import { useWeightContexts } from '@/hooks/useWeightSettings';
import { KittenWeighings } from '@/components/kittens/KittenWeighings';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useState, useMemo, useEffect } from 'react';
import { Scale, Loader2, TrendingUp, AlertTriangle, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DbKitten, useKittensByLitter } from '@/hooks/useKittens';
import { useUpdateKittenWeights } from '@/hooks/useKittenWeights';
import { toast } from 'sonner';
import { format, parseISO, addDays } from 'date-fns';
import { nb } from 'date-fns/locale';
import { kittenColors } from '@/lib/kittenColor';
import { isDeadKitten } from '@/lib/kittenCounts';
import { kittenWeightAge } from '@/lib/kittenWeightSeries';
import { changeWeightReading, mergeManualWeight, weightReadings, type LoggedWeight } from '@/lib/weightNote';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface KittenWeightTrackerProps {
  litterId: string;
  birthDate?: string | null;
}


export function KittenWeightTracker({ litterId, birthDate }: KittenWeightTrackerProps) {
  const [open, setOpen] = useState(false);
  const { isFoster } = useFosterAccess();
  const { data: allKittens, isLoading } = useKittensByLitter(litterId);
  const kittens = useMemo(() => (allKittens ?? []).filter(k => !isDeadKitten(k)), [allKittens]);
  const colors = useMemo(() => { const all=allKittens??[];const palette=kittenColors(all);return kittens.map(k=>palette[all.findIndex(a=>a.id===k.id)]); }, [kittens,allKittens]);
  const [graphMode,setGraphMode]=useState<'weight'|'grams'|'percent'>('weight');
  const [hidden,setHidden]=useState<Set<string>>(new Set());
  const [showAverage,setShowAverage]=useState(true);
  const updateWeights = useUpdateKittenWeights();
  const contexts = useWeightContexts([litterId]);
  const context = contexts.data?.[litterId];
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [weights, setWeights] = useState<Record<string, number | ''>>({});
  const [selectedTime, setSelectedTime] = useState('');
  
  // Table editing state
  const [tableWeights, setTableWeights] = useState<Record<string, Record<string, number | ''>>>({});
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [hasTableChanges, setHasTableChanges] = useState(false);
  const [dirtyCells, setDirtyCells] = useState<Set<string>>(new Set());

  // Get all unique dates from all kittens' weight logs
  const allDates = useMemo(() => {
    const dates = new Set<string>();
    kittens.forEach(kitten => {
      (kitten.weight_log || []).forEach(entry => {
        dates.add(entry.date);
      });
      // Also add birth date with birth weight
      if (birthDate && kitten.birth_weight) {
        dates.add(birthDate);
      }
    });
    // Add extra dates from user
    extraDates.forEach(d => dates.add(d));
    return Array.from(dates).sort();
  }, [kittens, birthDate, extraDates]);

  // Helper to get consistent kitten label
  const getKittenLabel = (kitten: DbKitten, index: number) => {
    const name = kitten.name || `Kattunge ${index + 1}`;
    const gender = kitten.gender === 'male' ? '♂' : kitten.gender === 'female' ? '♀' : '';
    return `${name} ${gender}`.trim();
  };

  const chartData = useMemo(()=>litterWeightGraph(kittens.filter(k=>!hidden.has(k.id)),birthDate,graphMode,context?.birthTimes),[kittens,hidden,birthDate,graphMode,context]);

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      // The fields start empty: what is typed is a new weighing
      setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
      setWeights({});
      setSelectedTime('');
      
      // Initialize table weights
      initializeTableWeights();
    } else {
      // Reset on close
      setExtraDates([]);
      setHasTableChanges(false);
    setDirtyCells(new Set());
    }
  };

  // Initialize table weights from current data
  const initializeTableWeights = () => {
    const initial: Record<string, Record<string, number | ''>> = {};
    allDates.forEach(date => {
      initial[date] = {};
      kittens.forEach(kitten => {
        if (date === birthDate && kitten.birth_weight) {
          initial[date][kitten.id] = kitten.birth_weight;
        } else {
          const entry = (kitten.weight_log || []).find(e => e.date === date);
          initial[date][kitten.id] = entry?.weight ?? '';
        }
      });
    });
    setTableWeights(initial);
    setHasTableChanges(false);
    setDirtyCells(new Set());
  };

  // Re-initialize when kittens or dates change
  useEffect(() => {
    if (open && kittens.length > 0) {
      const newTableWeights: Record<string, Record<string, number | ''>> = {};
      allDates.forEach(date => {
        newTableWeights[date] = { ...(tableWeights[date] || {}) };
        kittens.forEach(kitten => {
          if (!dirtyCells.has(`${date}:${kitten.id}`)) {
            if (date === birthDate && kitten.birth_weight) {
              newTableWeights[date][kitten.id] = kitten.birth_weight;
            } else {
              const entry = (kitten.weight_log || []).find(e => e.date === date);
              newTableWeights[date][kitten.id] = entry?.weight ?? '';
            }
          }
        });
      });
      setTableWeights(newTableWeights);
    }
  }, [allDates, kittens, open, dirtyCells]);

  const handleTableWeightChange = (date: string, kittenId: string, value: string) => {
    setDirtyCells(prev => new Set([...prev, `${date}:${kittenId}`]));
    setTableWeights(prev => ({
      ...prev,
      [date]: {
        ...prev[date],
        [kittenId]: value === '' ? '' : parseInt(value),
      },
    }));
    setHasTableChanges(true);
  };

  const addNewDateRow = () => {
    // Find the next date after the last one
    const lastDate = allDates.length > 0 ? allDates[allDates.length - 1] : format(new Date(), 'yyyy-MM-dd');
    const nextDate = format(addDays(parseISO(lastDate), 1), 'yyyy-MM-dd');
    
    if (!allDates.includes(nextDate)) {
      setExtraDates(prev => [...prev, nextDate]);
      setTableWeights(prev => ({
        ...prev,
        [nextDate]: {},
      }));
    }
  };

  const removeExtraDate = (date: string) => {
    setExtraDates(prev => prev.filter(d => d !== date));
    setTableWeights(prev => {
      const copy = { ...prev };
      delete copy[date];
      return copy;
    });
    setHasTableChanges(true);
  };

  const saveTableWeights = () => {
    const updates = kittens.map(kitten => {
      // Only the cells the breeder changed; the birth date is stored separately as birth weight
      const edits = allDates.flatMap(date => {
        if (date === birthDate || !dirtyCells.has(`${date}:${kitten.id}`)) return [];
        const weight = tableWeights[date]?.[kitten.id];
        const seen = (kitten.weight_log || []).find(e => e.date === date);
        if (typeof weight !== 'number' || weight <= 0 || seen?.weight === weight) return [];
        return [{ date, weight, seen }];
      });

      return {
        kittenId: kitten.id,
        change: (latest: LoggedWeight[]) => edits.reduce((log, { date, weight, seen }) => {
          if (!seen) return mergeManualWeight(log, date, weight);
          // Correct the weighing the breeder saw as the day's last one, and no other
          const readings = weightReadings(seen);
          const index = readings.length - 1;
          return changeWeightReading(log, { date, index, reading: readings[index] }, { date, weight, time: readings[index].time });
        }, latest),
      };
    });

    updateWeights.mutate(updates, {
      onSuccess: () => {
        toast.success('Alle vekter lagret');
        setHasTableChanges(false);
        setDirtyCells(new Set());
        setExtraDates([]);
      },
      onError: (error: Error) => {
        toast.error(error.message || 'Kunne ikke lagre vekter');
      },
    });
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setWeights({});
    setSelectedTime('');
  };

  // What is already registered for the chosen date (and time), shown in the empty field
  const registeredWeight = (kitten: DbKitten) => {
    const entry = (kitten.weight_log || []).find(e => e.date === selectedDate);
    if (!entry || !selectedTime) return entry?.weight;
    return weightReadings(entry).find(r => r.time === selectedTime)?.weight;
  };

  const handleSaveWeights = () => {
    const date = selectedDate;
    const time = selectedTime || undefined;
    const updates = kittens.map(kitten => {
      const newWeight = weights[kitten.id];
      return {
        kittenId: kitten.id,
        change: (latest: LoggedWeight[]) => typeof newWeight === 'number'
          ? mergeManualWeight(latest, date, newWeight, time)
          : latest,
      };
    });

    updateWeights.mutate(updates, {
      onSuccess: () => {
        toast.success('Vekter oppdatert');
        setWeights({});
      },
      onError: (error: Error) => {
        toast.error(error.message || 'Kunne ikke lagre vekter');
      },
    });
  };

  const formatDateLabel = (dateStr: string, previousDate?: string) => {
    try {
      const age = kittenWeightAge(dateStr, birthDate, previousDate);
      return `${format(parseISO(dateStr), 'dd.MM.yyyy', { locale: nb })}${age ? ` (${age})` : ''}`;
    } catch {
      return dateStr;
    }
  };

  if (kittens.length === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Scale className="h-4 w-4 mr-2" />
          Vektutvikling
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Vektutvikling for kattunger
          </DialogTitle>
          <DialogDescription>
            Registrer daglig vekt for å følge utviklingen
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-3"><div className="flex flex-wrap gap-2">{kittens.map((kitten, index) => <KittenWeighings key={kitten.id} kittenId={kitten.id} litterId={litterId} name={kitten.name || `Kattunge ${index + 1}`} birthDate={birthDate} />)}</div><Tabs defaultValue="chart" className="space-y-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="chart">Diagram</TabsTrigger>
              <TabsTrigger value="table">Tabell</TabsTrigger>
              <TabsTrigger value="register">Registrer</TabsTrigger>
              <TabsTrigger value="guide">Veiledning</TabsTrigger>
            </TabsList>

            <TabsContent value="chart" className="space-y-4">
              <div className="flex flex-wrap gap-2" aria-label="Velg kullgraf">{([['weight','Vektkurve'],['grams','Daglig økning i gram'],['percent','Daglig økning i prosent']] as const).map(([mode,text])=><Button key={mode} size="sm" variant={graphMode===mode?'default':'outline'} onClick={()=>setGraphMode(mode)}>{text}</Button>)}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-2">{kittens.map((k,i)=><label key={k.id} className="flex min-h-11 items-center gap-2" style={{color:colors[i]}}><Checkbox checked={!hidden.has(k.id)} onCheckedChange={checked=>setHidden(previous=>{const next=new Set(previous);checked?next.delete(k.id):next.add(k.id);return next;})}/>{getKittenLabel(k,i)}</label>)}<label className="flex min-h-11 items-center gap-2"><Checkbox checked={showAverage} onCheckedChange={v=>setShowAverage(!!v)}/>Kullgjennomsnitt</label></div>
              <p className="text-xs text-muted-foreground">Gjennomsnittet gjelder valgte kattunger med registrert verdi den dagen. Økning beregnes mellom registrerte nabodatoer, ikke over manglende dager.</p>
              {chartData.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
                  <Scale className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p>Ingen vektdata registrert ennå</p>
                  <p className="text-sm">Gå til "Registrer" for å legge inn vekter</p>
                </div>
              ) : (
                <div className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tick={({ x, y, payload }) => {
                          const date = String(payload.value);
                          const index = allDates.indexOf(date);
                          const age = kittenWeightAge(date, birthDate, allDates[index - 1]);
                          return <text x={x} y={y} textAnchor="middle" fill="currentColor"><tspan x={x} dy="16">{format(parseISO(date), 'dd.MM.yyyy')}</tspan>{age && <tspan x={x} dy="14">{age}</tspan>}</text>;
                        }}
                        height={48}
                        className="text-xs"
                      />
                      <YAxis 
                        label={{ value: graphMode==='percent'?'Økning (%)':graphMode==='grams'?'Økning (gram)':'Vekt (gram)', angle: -90, position: 'insideLeft' }}
                        className="text-xs"
                      />
                      <Tooltip 
                        labelFormatter={(date) => formatDateLabel(String(date))}
                        formatter={(value: number) => [`${value.toLocaleString('nb-NO',{maximumFractionDigits:1})}${graphMode==='percent'?' %':' g'}`, '']}
                      />
                      <Legend />
                      {kittens.map((kitten, index) => !hidden.has(kitten.id) && (
                        <Line
                          key={kitten.id}
                          type="monotone"
                          dataKey={kitten.id}
                          name={getKittenLabel(kitten,index)}
                          stroke={colors[index]}
                          strokeWidth={2}
                          dot={{r:4}}
                          connectNulls={false}
                        />
                      ))}
                      {showAverage && <Line dataKey="average" name="Kullgjennomsnitt" stroke="hsl(var(--foreground))" strokeDasharray="6 4" dot={false} connectNulls={false}/>}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </TabsContent>

            <TabsContent value="table" className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm text-muted-foreground">
                  Klikk i cellene for å rette dagens siste veiing. Tidligere veiinger beholdes; tomme felt sletter ikke historikk.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addNewDateRow}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Legg til dag
                  </Button>
                  {hasTableChanges && (
                    <Button
                      size="sm"
                      onClick={saveTableWeights}
                      disabled={updateWeights.isPending}
                    >
                      {updateWeights.isPending ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-1" />
                      )}
                      Lagre alle
                    </Button>
                  )}
                </div>
              </div>

              {allDates.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
                  <Scale className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p>Ingen vektdata registrert ennå</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={addNewDateRow}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Legg til første dag
                  </Button>
                </div>
              ) : (
                <div className="border rounded-lg overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold w-32">Dato</TableHead>
                        {kittens.map((kitten, index) => (
                          <TableHead 
                            key={kitten.id} 
                            className="text-center min-w-[100px]"
                            style={{ 
                              backgroundColor: `${colors[index]}20`,
                            }}
                          >
                            {getKittenLabel(kitten, index)}
                          </TableHead>
                        ))}
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allDates.map((date, dateIndex) => {
                        const isExtraDate = extraDates.includes(date);
                        const isBirthDate = date === birthDate;
                        
                        return (
                          <TableRow key={date}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <span>
                                  <span className="block whitespace-nowrap">{format(parseISO(date), 'dd.MM.yyyy', { locale: nb })}</span>
                                  {kittenWeightAge(date, birthDate, allDates[dateIndex - 1]) && <span className="block text-xs font-normal text-muted-foreground">{kittenWeightAge(date, birthDate, allDates[dateIndex - 1])}</span>}
                                </span>
                                {isBirthDate && (
                                  <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                    Fødsel
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            {kittens.map((kitten, index) => {
                              const value = tableWeights[date]?.[kitten.id] ?? '';
                              const previous = (kitten.weight_log || []).find((entry) => entry.date === date);
                              const savedTime = previous && previous.weight === value ? previous.time : undefined;
                              
                              // Birth weight is read-only (managed separately)
                              if (isBirthDate && kitten.birth_weight) {
                                return (
                                  <TableCell 
                                    key={kitten.id} 
                                    className="text-center p-2"
                                    style={{ backgroundColor: `${colors[index]}10` }}
                                  >
                                    <span className="text-muted-foreground">{kitten.birth_weight}g</span>
                                    {previous && <div className="mt-1 text-xs text-muted-foreground">{weightReadings(previous).map((r, i) => <div key={i}>{r.weight} g{r.time ? ` kl. ${r.time}` : ''}</div>)}</div>}
                                  </TableCell>
                                );
                              }
                              
                              return (
                                <TableCell 
                                  key={kitten.id} 
                                  className="text-center p-1"
                                  style={{ backgroundColor: `${colors[index]}10` }}
                                >
                                  <Input
                                    aria-label={`Vekt for ${getKittenLabel(kitten, index)} ${formatDateLabel(date)}`}
                                    type="number"
                                    value={value}
                                    onChange={(e) => handleTableWeightChange(date, kitten.id, e.target.value)}
                                    placeholder="-"
                                    className="h-8 text-center w-full min-w-[70px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  />
                                  {savedTime && <span className="mt-1 block text-[11px] text-muted-foreground">kl. {savedTime}</span>}
                                  {previous && weightReadings(previous).length > 1 && <div className="mt-1 text-xs text-muted-foreground">{weightReadings(previous).map((r, i) => <div key={i}>{r.weight} g{r.time ? ` kl. ${r.time}` : ''}</div>)}</div>}
                                </TableCell>
                              );
                            })}
                            <TableCell className="p-1">
                              {isExtraDate && !isFoster && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeExtraDate(date)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {hasTableChanges && (
                <div className="flex justify-end">
                  <Button
                    onClick={saveTableWeights}
                    disabled={updateWeights.isPending}
                  >
                    {updateWeights.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Lagre alle endringer
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="register" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tracker-weight-date">Dato</Label>
                  <Input
                    id="tracker-weight-date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="max-w-xs"
                  />
                  {kittenWeightAge(selectedDate, birthDate) && <p className="text-xs text-muted-foreground">{kittenWeightAge(selectedDate, birthDate)}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tracker-weight-time">Klokkeslett (valgfritt)</Label>
                  <Input
                    id="tracker-weight-time"
                    type="time"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="max-w-xs"
                  />
                  <p className="text-xs text-muted-foreground">Nytt klokkeslett legger til en veiing. Samme dato og klokkeslett retter den veiingen. Klokkeslett er valgfritt, og tidligere vekter beholdes.</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {kittens.map((kitten, index) => (
                  <div 
                    key={kitten.id} 
                    className="p-3 border rounded-lg space-y-2"
                    style={{ 
                      borderColor: colors[index],
                      borderWidth: '2px',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span 
                        className="flex items-center justify-center h-6 w-6 rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: colors[index] }}
                      >
                        {index + 1}
                      </span>
                      <span className="font-medium">
                        {getKittenLabel(kitten, index)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`Vekt for ${getKittenLabel(kitten, index)}`}
                        type="number"
                        placeholder={registeredWeight(kitten) ? `Registrert: ${registeredWeight(kitten)} g` : 'Vekt i gram'}
                        value={weights[kitten.id] ?? ''}
                        onChange={(e) => setWeights(prev => ({
                          ...prev,
                          [kitten.id]: e.target.value === '' ? '' : parseInt(e.target.value),
                        }))}
                        className="h-9"
                      />
                      <span className="text-sm text-muted-foreground">g</span>
                    </div>
                  </div>
                ))}
              </div>

              <Button 
                onClick={handleSaveWeights} 
                disabled={updateWeights.isPending}
                className="w-full sm:w-auto"
              >
                {updateWeights.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Lagre vekter for {formatDateLabel(selectedDate)}
              </Button>
            </TabsContent>

            <TabsContent value="guide" className="space-y-6">
              <div className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    🐱 Normal fødselsvekt – Sibirsk katt / Neva Masquerade
                  </h3>
                  <ul className="text-sm space-y-1 text-blue-800 dark:text-blue-200">
                    <li><strong>Normal:</strong> 90–120 g</li>
                    <li><strong>Helt greit:</strong> 80–130 g</li>
                    <li className="text-amber-700 dark:text-amber-400"><strong>Obs:</strong> &lt; 75–80 g → følg ekstra tett</li>
                    <li className="text-muted-foreground">135–140 g → ofte store linjer / få kullsøsken</li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-2">
                    Hannkatter er ofte litt tyngre enn hunner allerede ved fødsel, men ikke alltid.
                  </p>
                </div>

                <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <h3 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                    📈 Vektøkning – det viktigste å følge med på
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <h4 className="font-medium text-green-800 dark:text-green-200 mb-1">🔹 Per døgn (første 2 uker)</h4>
                      <ul className="space-y-1 text-green-700 dark:text-green-300">
                        <li><strong>Minimum:</strong> +8–10 g</li>
                        <li><strong>Ideelt:</strong> +10–15 g</li>
                        <li className="text-red-600 dark:text-red-400"><strong>Varsel:</strong> 0 g økning eller vektnedgang → må følges opp umiddelbart</li>
                      </ul>
                      <p className="text-xs text-muted-foreground mt-2">
                        👉 En kattunge skal øke hver eneste dag de første 10–14 dagene.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium text-green-800 dark:text-green-200 mb-1">🔹 Per uke</h4>
                      <ul className="space-y-1 text-green-700 dark:text-green-300">
                        <li><strong>Tommelregel:</strong> ≈ 100 g per uke</li>
                        <li>Uke 1: +70–100 g</li>
                        <li>Uke 2: +90–120 g</li>
                        <li>Uke 3–4: +100–150 g</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="bg-card border rounded-lg p-4">
                  <h3 className="font-semibold mb-3">📊 Veiledende vektkurve (Sibir / Neva)</h3>
                  <div className="overflow-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 pr-4 font-medium">Alder</th>
                          <th className="text-left py-2 font-medium">Ca. vekt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        <tr><td className="py-1.5 pr-4">Fødsel</td><td>90–120 g</td></tr>
                        <tr><td className="py-1.5 pr-4">1 uke</td><td>180–220 g</td></tr>
                        <tr><td className="py-1.5 pr-4">2 uker</td><td>280–350 g</td></tr>
                        <tr><td className="py-1.5 pr-4">3 uker</td><td>380–500 g</td></tr>
                        <tr><td className="py-1.5 pr-4">4 uker</td><td>480–650 g</td></tr>
                        <tr><td className="py-1.5 pr-4">5 uker</td><td>600–800 g</td></tr>
                        <tr><td className="py-1.5 pr-4">8 uker</td><td>1,0–1,3 kg</td></tr>
                        <tr><td className="py-1.5 pr-4">12 uker</td><td>1,5–2,0+ kg</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Neva følger samme kurve som Sibir – fargen spiller ingen rolle, linjene gjør.
                  </p>
                </div>

                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <h3 className="font-semibold text-red-900 dark:text-red-100 mb-2">
                    🚨 Når bør du reagere?
                  </h3>
                  <ul className="text-sm space-y-1 text-red-800 dark:text-red-200">
                    <li>• Kattungen ikke legger på seg ett døgn</li>
                    <li>• Vekten øker &lt; 7–8 g/døgn flere dager på rad</li>
                    <li>• Én kattunge konsekvent henger 20–30 % bak søsken</li>
                  </ul>
                  <div className="mt-3 text-sm">
                    <p className="font-medium text-red-900 dark:text-red-100">Tiltak:</p>
                    <ul className="text-red-700 dark:text-red-300 space-y-1">
                      <li>• Sjekke at den faktisk får die</li>
                      <li>• Veie før/etter mating</li>
                      <li>• Evt. støttefôring tidlig (ikke vente)</li>
                    </ul>
                  </div>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                  <h3 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
                    💡 Pro tips (som redder kull)
                  </h3>
                  <ul className="text-sm space-y-1 text-amber-800 dark:text-amber-200">
                    <li>• Vei samme tidspunkt hver dag</li>
                    <li>• Noter i gram (ikke "cirka")</li>
                    <li>• Se på trend, ikke bare enkeltmålinger</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs></div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Lukk
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
