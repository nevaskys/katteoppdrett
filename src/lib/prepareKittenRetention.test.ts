import { beforeEach, expect, it, vi } from 'vitest';
import { prepareKittenRetention } from './prepareKittenRetention';
import { RetentionCancelled } from './retainedKittenDecision';
const api=vi.hoisted(()=>({getUser:vi.fn(),from:vi.fn(),rpc:vi.fn(),ask:vi.fn(),current:null as any,linked:null as any}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{getUser:api.getUser},from:api.from,rpc:api.rpc}}));
vi.mock('./retainedKittenDecision',async importOriginal=>({...await importOriginal<typeof import('./retainedKittenDecision')>(),askRetention:api.ask}));
const fields={id:'k',litterId:'l',status:'keeping' as const,name:'Testskys Luna',gender:'female' as const};
beforeEach(()=>{
 vi.clearAllMocks();api.current={user_id:'owner',name:'Testskys Luna',gender:'female',retained_cat_id:null};api.linked=null;
 api.getUser.mockResolvedValue({data:{user:{id:'owner'}},error:null});
 api.from.mockImplementation(table=>{const chain={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockImplementation(async()=>({data:table==='kittens'?api.current:table==='cats'?api.linked:{birth_date:'2026-10-01'},error:null}))};return chain;});
 api.rpc.mockResolvedValue({data:[{id:'cat',name:'IC Testskys Luna',date_of_birth:'2026-10-01',gender:'female',color:null,ems_code:null,registration_number:null,updated_at:'2026-12-26'}],error:null});
 api.ask.mockResolvedValue({action:'link',catId:'cat',updatedAt:'2026-12-26',useKitten:{}});
});
it('asks before a possible duplicate and returns only the explicitly chosen link',async()=>{
 const result=await prepareKittenRetention(fields);
 expect(api.rpc).toHaveBeenCalledWith('retained_cat_candidates',{_name:'Testskys Luna',_birth_date:'2026-10-01'});
 expect(api.ask).toHaveBeenCalledOnce();expect(result.retentionChoice).toMatchObject({action:'link',catId:'cat'});
});
it('does not create or link when the breeder cancels',async()=>{
 api.ask.mockRejectedValue(new RetentionCancelled());await expect(prepareKittenRetention(fields)).rejects.toBeInstanceOf(RetentionCancelled);
 expect(api.from.mock.calls.every(([table])=>['cats','kittens','litters'].includes(table))).toBe(true);
});
it('accepts the explicit new-cat alternative rather than silently linking',async()=>{
 api.ask.mockResolvedValue({action:'new'});expect((await prepareKittenRetention(fields)).retentionChoice).toEqual({action:'new'});
});
it('a foster never reads the owner duplicate list or decides a cat link',async()=>{
 api.current.user_id='other-owner';expect(await prepareKittenRetention(fields)).toEqual(fields);expect(api.rpc).not.toHaveBeenCalled();expect(api.ask).not.toHaveBeenCalled();
});
it('an established link stays unchanged without another merge question',async()=>{
 api.current.retained_cat_id='existing';expect(await prepareKittenRetention(fields)).toEqual(fields);expect(api.ask).not.toHaveBeenCalled();
});
it('blocks saving if the duplicate lookup fails',async()=>{
 api.rpc.mockResolvedValue({data:null,error:new Error('Read failed')});await expect(prepareKittenRetention(fields)).rejects.toThrow('Read failed');expect(api.ask).not.toHaveBeenCalled();
});
it('does not invent a birth date when one is absent',async()=>{
 await prepareKittenRetention(fields,null);expect(api.rpc).toHaveBeenCalledWith('retained_cat_candidates',{_name:'Testskys Luna',_birth_date:null});
});
it('leaves non-retained kittens untouched',async()=>{
 const f={...fields,status:'available' as const};expect(await prepareKittenRetention(f)).toEqual(f);expect(api.getUser).not.toHaveBeenCalled();
});