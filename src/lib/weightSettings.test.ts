import {it,expect} from 'vitest';
import {normalizeWeightSettings,DEFAULT_WEIGHT_SETTINGS} from './weightSettings';
it('bruker eierens veiledende standardgrenser når ingen er lagret',()=>{expect(normalizeWeightSettings(null)).toEqual(DEFAULT_WEIGHT_SETTINGS);});
it('beholder gyldige egne grenser og avviser ugyldige verdier uten å ødelegge vurderingen',()=>{
 expect(normalizeWeightSettings({normalGrams:12,followGrams:7,siblingLowerPercent:25,reminders:true})).toMatchObject({normalGrams:12,followGrams:7,siblingLowerPercent:25,reminders:true});
 expect(normalizeWeightSettings({criticalLossPercent:-10,normalGrams:NaN,reminders:'true'})).toEqual(DEFAULT_WEIGHT_SETTINGS);
 const settings=normalizeWeightSettings({normalPercent:2,followPercent:4});expect(settings.followPercent).toBeLessThan(settings.normalPercent);
});


import {DEFAULT_GAIN_RULES,gainBelowRule,normalizeGainRules,resolvedWeightSettings,classifyDailyWeight} from './weightSettings';
const rules=()=>structuredClone(DEFAULT_GAIN_RULES);
it('OG krever begge aktive grenser, ELLER minst én',()=>{
 const rule={grams:8,percent:5,useGrams:true,usePercent:true,operator:'and' as const};
 expect(gainBelowRule(14,2.8,rule)).toBe(false);
 expect(gainBelowRule(14,2.8,{...rule,operator:'or'})).toBe(true);
 expect(gainBelowRule(7,1.4,rule)).toBe(true);
 expect(gainBelowRule(8,5,rule)).toBe(false);
});
it('gram eller prosent kan aktiveres hver for seg',()=>{
 expect(gainBelowRule(14,2.8,{...DEFAULT_GAIN_RULES.young})).toBe(false);
 expect(gainBelowRule(14,2.8,{...DEFAULT_GAIN_RULES.young,useGrams:false,usePercent:true})).toBe(true);
});
it('kattunge går foran kull som går foran aldersstandard; reset fjerner eget valg',()=>{
 const litter=rules();litter.young.grams=20;const own=rules();own.young.grams=12;
 const context={settings:DEFAULT_WEIGHT_SETTINGS,birthTimes:{},litterRules:litter,kittenRules:{a:own}};
 expect(resolvedWeightSettings(context,'a')).toMatchObject({source:'kattungen',settings:{gainRules:{young:{grams:12}}}});
 context.kittenRules.a=null;
 expect(resolvedWeightSettings(context,'a')).toMatchObject({source:'kullet',settings:{gainRules:{young:{grams:20}}}});
 context.litterRules=null;
 expect(resolvedWeightSettings(context,'a')).toMatchObject({source:'aldersstandard',settings:{normalGrams:8}});
});
it('avviser ugyldige aktive grenser og tillater at begge er av',()=>{
 const r=rules();expect(normalizeGainRules(r)).toEqual(r);r.young.grams=-1;expect(normalizeGainRules(r)).toBeNull();r.young.grams=0;expect(normalizeGainRules(r)).toBeNull();r.young.useGrams=false;expect(normalizeGainRules(r)).not.toBeNull();
});
it('vekttap og nulløkning varsles selv med alle økningsgrenser slått av',()=>{
 const r=rules();r.newborn.usePercent=false;r.young.useGrams=false;
 expect(classifyDailyWeight(0,0,10,{...DEFAULT_WEIGHT_SETTINGS,gainRules:r})).toBe('red');
 expect(classifyDailyWeight(-10,-10,10,{...DEFAULT_WEIGHT_SETTINGS,gainRules:r})).toBe('critical');
 expect(classifyDailyWeight(1,0.1,10,{...DEFAULT_WEIGHT_SETTINGS,gainRules:r})).toBe('green');
});
