import { describe, it, expect } from 'vitest';
import { unseenWeightWarnings, weightAlertSignature } from './weightAlertAcknowledgement';
import type { WeightAlert } from './kittenWeightAnalysis';
const alert: WeightAlert = { kind:'daily', level:'yellow', title:'Lav økning', message:'Følg med', weighing:{ date:'2026-12-25', time:'10:00', weight:200 } };
describe('vektvarsler merket som sett', () => {
  const warnings = [{kittenId:'a',alerts:[alert]}];
  const seen = [{kitten_id:'a',signature:weightAlertSignature([alert])}];
  it('skjuler bare samme varsel for samme kattunge', () => {
    expect(unseenWeightWarnings(warnings,seen)).toEqual([]);
    expect(unseenWeightWarnings([{...warnings[0],kittenId:'b'}],seen)).toHaveLength(1);
  });
  it('viser varsler etter en ny veiing og en forverring igjen', () => {
    expect(unseenWeightWarnings([{kittenId:'a',alerts:[{...alert,weighing:{...alert.weighing,time:'12:00'}}]}],seen)).toHaveLength(1);
    expect(unseenWeightWarnings([{kittenId:'a',alerts:[{...alert,level:'red'}]}],seen)).toHaveLength(1);
    expect(unseenWeightWarnings([{kittenId:'a',alerts:[{...alert,weighing:{...alert.weighing,weight:190}}]}],seen)).toHaveLength(1);
  });
  it('endrer ikke varsler eller vektdata',()=>{
    const original=JSON.stringify(warnings); unseenWeightWarnings(warnings,seen); expect(JSON.stringify(warnings)).toBe(original);
  });
});
