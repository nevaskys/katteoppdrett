import { expect, it } from 'vitest';
import { askRetention, currentRetention, finishRetention, RetentionCancelled } from './retainedKittenDecision';
const source={name:'Testkatt',birthDate:null,gender:'female',color:null,emsCode:null};
it('does not decide automatically; a link requires an explicit answer',async()=>{
 const pending=askRetention(source,[]);
 expect(currentRetention()?.source).toEqual(source);
 const answer={action:'link' as const,catId:'own-cat',updatedAt:'2026-12-26',useKitten:{}};
 finishRetention(answer);
 await expect(pending).resolves.toEqual(answer);
 expect(currentRetention()).toBeNull();
});
it('cancelling rejects before a caller can save a retained cat',async()=>{
 const pending=askRetention(source,[]);
 const result=expect(pending).rejects.toBeInstanceOf(RetentionCancelled);
 finishRetention(null);
 await result;
});