import {it,expect} from 'vitest';
import {litterWeightGraph} from './litterWeightGraph';
it('kullgrafen bruker siste verdi på fødselsdagen, samme som individuell kurve',()=>{
 const k={id:'a',birth_weight:100,weight_log:[{date:'2026-12-20',weight:110,readings:[{weight:105,time:'08:00'},{weight:110,time:'20:00'}]}]};
 expect(litterWeightGraph([k],'2026-12-20','weight')).toEqual([{date:'2026-12-20',a:110,average:110}]);
});
it('snitt utelater manglende veiinger og følger valgte kattunger',()=>{
 const a={id:'a',birth_weight:null,weight_log:[{date:'2026-12-20',weight:100},{date:'2026-12-21',weight:110}]};
 const b={id:'b',birth_weight:null,weight_log:[{date:'2026-12-20',weight:200}]};
 expect(litterWeightGraph([a,b],null,'weight').map(r=>r.average)).toEqual([150,110]);
 expect(litterWeightGraph([a],null,'grams')).toEqual([{date:'2026-12-21',a:10,average:10}]);
 expect(litterWeightGraph([a],null,'percent')).toEqual([{date:'2026-12-21',a:10,average:10}]);
});
