import {it,expect} from 'vitest';
import {normalizeWeightSettings,DEFAULT_WEIGHT_SETTINGS} from './weightSettings';
it('bruker eierens veiledende standardgrenser når ingen er lagret',()=>{expect(normalizeWeightSettings(null)).toEqual(DEFAULT_WEIGHT_SETTINGS);});
it('beholder gyldige egne grenser og avviser ugyldige verdier uten å ødelegge vurderingen',()=>{
 expect(normalizeWeightSettings({normalGrams:12,followGrams:7,siblingLowerPercent:25,reminders:true})).toMatchObject({normalGrams:12,followGrams:7,siblingLowerPercent:25,reminders:true});
 expect(normalizeWeightSettings({criticalLossPercent:-10,normalGrams:NaN,reminders:'true'})).toEqual(DEFAULT_WEIGHT_SETTINGS);
 const settings=normalizeWeightSettings({normalPercent:2,followPercent:4});expect(settings.followPercent).toBeLessThan(settings.normalPercent);
});
