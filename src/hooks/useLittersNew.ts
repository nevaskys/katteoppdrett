import { reproductionForBirth, followsPregnancy } from '@/lib/reproduction';
import { litterBuyersInfo } from './buyerInfo';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Litter, LitterStatus, MotherWeightEntry, PregnancyNoteEntry } from '@/types/litter';
import { Json } from '@/integrations/supabase/types';
import { parseBirthLog } from '@/lib/birthLog';

interface DbLitter {
  id: string;
  updated_by?: string | null;
  name: string;
  status: string;
  mother_id: string | null;
  father_id: string | null;
  external_father_name: string | null;
  external_father_pedigree_url: string | null;
  mating_date: string | null;
  mating_date_from: string | null;
  mating_date_to: string | null;
  expected_date: string | null;
  birth_date: string | null;
  completion_date: string | null;
  reasoning: string | null;
  inbreeding_coefficient: number | null;
  blood_type_notes: string | null;
  alternative_combinations: string | null;
  mating_notes: string | null;
  pregnancy_notes: string | null;
  pregnancy_notes_log: Json;
  mother_weight_log: Json;
  kitten_count: number | null;
  birth_notes: string | null;
  nrr_registered: boolean | null;
  evaluation: string | null;
  buyers_info: string | null;
  deadline_dates?: Json;
  handover_checklist?: Json;
  birth_log?: Json;
  reproduction?: Json;
  notes: string | null;
  images: string[] | null;
  created_at: string;
  updated_at: string;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function dbToLitter(db: DbLitter): Litter {
  const motherWeightLog = Array.isArray(db.mother_weight_log) 
    ? (db.mother_weight_log as unknown as MotherWeightEntry[])
    : [];
  
  const pregnancyNotesLog = Array.isArray(db.pregnancy_notes_log) 
    ? (db.pregnancy_notes_log as unknown as PregnancyNoteEntry[])
    : [];
  
  return {
    id: db.id,
    reproduction: reproductionForBirth(db.reproduction, db.birth_date),
    name: db.name,
    status: (db.status as LitterStatus) || 'planned',
    motherId: db.mother_id,
    fatherId: db.father_id,
    externalFatherName: db.external_father_name,
    externalFatherPedigreeUrl: db.external_father_pedigree_url,
    matingDate: db.mating_date,
    matingDateFrom: db.mating_date_from,
    matingDateTo: db.mating_date_to,
    expectedDate: db.expected_date,
    birthDate: db.birth_date,
    completionDate: db.completion_date,
    reasoning: db.reasoning,
    inbreedingCoefficient: db.inbreeding_coefficient,
    bloodTypeNotes: db.blood_type_notes,
    alternativeCombinations: db.alternative_combinations,
    matingNotes: db.mating_notes,
    pregnancyNotes: db.pregnancy_notes,
    pregnancyNotesLog,
    motherWeightLog,
    kittenCount: db.kitten_count,
    birthNotes: db.birth_notes,
    nrrRegistered: db.nrr_registered ?? false,
    evaluation: db.evaluation,
    buyersInfo: db.buyers_info,
    deadlineDates: isPlainObject(db.deadline_dates) ? (db.deadline_dates as Record<string, string>) : {},
    handoverChecklist: isPlainObject(db.handover_checklist) ? (db.handover_checklist as Record<string, boolean>) : {},
    birthLog: parseBirthLog(db.birth_log),
    notes: db.notes,
    images: db.images || [],
    createdAt: db.created_at,
    updatedAt: db.updated_at,
    updatedBy: db.updated_by ?? null,
  };
}

function litterToDb(litter: Partial<Litter>) {
  return {
    name: litter.name,
    reproduction: (litter.reproduction ?? null) as unknown as Json,
    status: litter.status || 'planned',
    mother_id: litter.motherId || null,
    father_id: litter.fatherId || null,
    external_father_name: litter.externalFatherName || null,
    external_father_pedigree_url: litter.externalFatherPedigreeUrl || null,
    mating_date: litter.matingDate || null,
    mating_date_from: litter.matingDateFrom || null,
    mating_date_to: litter.matingDateTo || null,
    expected_date: litter.expectedDate || null,
    birth_date: litter.birthDate || null,
    completion_date: litter.completionDate || null,
    reasoning: litter.reasoning || null,
    inbreeding_coefficient: litter.inbreedingCoefficient || null,
    blood_type_notes: litter.bloodTypeNotes || null,
    alternative_combinations: litter.alternativeCombinations || null,
    mating_notes: litter.matingNotes || null,
    pregnancy_notes: litter.pregnancyNotes || null,
    pregnancy_notes_log: (litter.pregnancyNotesLog || []) as unknown as Json,
    mother_weight_log: (litter.motherWeightLog || []) as unknown as Json,
    kitten_count: litter.kittenCount || null,
    birth_notes: litter.birthNotes || null,
    nrr_registered: litter.nrrRegistered || false,
    evaluation: litter.evaluation || null,
    buyers_info: litter.buyersInfo || null,
    notes: litter.notes || null,
    images: litter.images || [],
  };
}

// Partial update function - only includes fields that are explicitly provided
function litterToDbPartial(litter: Partial<Litter>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  
  if (litter.reproduction !== undefined) result.reproduction = litter.reproduction as unknown as Json;
  if (litter.name !== undefined) result.name = litter.name;
  if (litter.status !== undefined) result.status = litter.status;
  if (litter.motherId !== undefined) result.mother_id = litter.motherId;
  if (litter.fatherId !== undefined) result.father_id = litter.fatherId;
  if (litter.externalFatherName !== undefined) result.external_father_name = litter.externalFatherName;
  if (litter.externalFatherPedigreeUrl !== undefined) result.external_father_pedigree_url = litter.externalFatherPedigreeUrl;
  if (litter.matingDate !== undefined) result.mating_date = litter.matingDate;
  if (litter.matingDateFrom !== undefined) result.mating_date_from = litter.matingDateFrom;
  if (litter.matingDateTo !== undefined) result.mating_date_to = litter.matingDateTo;
  if (litter.expectedDate !== undefined) result.expected_date = litter.expectedDate;
  if (litter.birthDate !== undefined) result.birth_date = litter.birthDate;
  if (litter.completionDate !== undefined) result.completion_date = litter.completionDate;
  if (litter.reasoning !== undefined) result.reasoning = litter.reasoning;
  if (litter.inbreedingCoefficient !== undefined) result.inbreeding_coefficient = litter.inbreedingCoefficient;
  if (litter.bloodTypeNotes !== undefined) result.blood_type_notes = litter.bloodTypeNotes;
  if (litter.alternativeCombinations !== undefined) result.alternative_combinations = litter.alternativeCombinations;
  if (litter.matingNotes !== undefined) result.mating_notes = litter.matingNotes;
  if (litter.pregnancyNotes !== undefined) result.pregnancy_notes = litter.pregnancyNotes;
  if (litter.pregnancyNotesLog !== undefined) result.pregnancy_notes_log = litter.pregnancyNotesLog as unknown as Json;
  if (litter.motherWeightLog !== undefined) result.mother_weight_log = litter.motherWeightLog as unknown as Json;
  if (litter.kittenCount !== undefined) result.kitten_count = litter.kittenCount;
  if (litter.birthNotes !== undefined) result.birth_notes = litter.birthNotes;
  if (litter.nrrRegistered !== undefined) result.nrr_registered = litter.nrrRegistered;
  if (litter.evaluation !== undefined) result.evaluation = litter.evaluation;
  if (litter.buyersInfo !== undefined) result.buyers_info = litter.buyersInfo ?? ''; // '' clears it
  if (litter.deadlineDates !== undefined) result.deadline_dates = litter.deadlineDates as unknown as Json;
  if (litter.handoverChecklist !== undefined) result.handover_checklist = litter.handoverChecklist as unknown as Json;
  if (litter.notes !== undefined) result.notes = litter.notes;
  if (litter.images !== undefined) result.images = litter.images;
  
  return result;
}

export function useLittersGrouped() {
  return useQuery({
    queryKey: ['litters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('litters')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const litters = (data as DbLitter[]).map(dbToLitter);
      
      return {
        planned: litters.filter(l => l.status === 'planned' && followsPregnancy(l.reproduction)),
        pending: litters.filter(l => l.status === 'pending' && followsPregnancy(l.reproduction)),
        active: litters.filter(l => l.status === 'active' && !l.reproduction?.historical),
        completed: litters.filter(l => l.status === 'completed'),
        all: litters,
      };
    },
  });
}

export function useLitterById(id: string | undefined) {
  return useQuery({
    queryKey: ['litters', id],
    queryFn: async () => {
      if (!id) return null;
      
      const { data, error } = await supabase
        .from('litters')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      
      if (error) throw error;
      if (!data) return null;
      
      return { ...dbToLitter(data as DbLitter), buyersInfo: await litterBuyersInfo(id) };
    },
    enabled: !!id,
  });
}

export function useCreateLitter() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (litter: Partial<Litter> & { name: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('litters')
        .insert({ ...litterToDb(litter), user_id: user.id })
        .select()
        .single();
      
      if (error) throw error;
      return dbToLitter(data as DbLitter);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['litters'] });
      queryClient.invalidateQueries({ queryKey: ['cat-weight-entries'] });
      queryClient.invalidateQueries({ queryKey: ['cat-litters'] });
      queryClient.invalidateQueries({ queryKey: ['litter-stats'] });
      queryClient.invalidateQueries({ queryKey: ['cat-matings'] });
    },
  });
}

export function useUpdateLitterNew() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (litter: Partial<Litter> & { id: string }) => {
      const { id, ...rest } = litter;
      // Use partial update to only update fields that are explicitly provided
      const updateData = litterToDbPartial(rest);
      
      const { data, error } = await supabase
        .from('litters')
        .update(updateData as never)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      // The saved row no longer carries the buyers; they are kept in the owner-only table.
      return { ...dbToLitter(data as DbLitter), buyersInfo: await litterBuyersInfo(id) };
    },
    onSuccess: (savedLitter, litter) => {
      queryClient.invalidateQueries({ queryKey: ['cat-weight-entries'] });
      queryClient.invalidateQueries({ queryKey: ['cat-litters'] });
      queryClient.invalidateQueries({ queryKey: ['litter-stats'] });
      queryClient.invalidateQueries({ queryKey: ['cat-matings'] });
      queryClient.setQueryData(['litters', litter.id], savedLitter);
      queryClient.invalidateQueries({ queryKey: ['litters'] });
      queryClient.invalidateQueries({ queryKey: ['litters', litter.id] });
    },
  });
}

export function useUpdateLitterStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: LitterStatus }) => {
      const { data, error } = await supabase
        .from('litters')
        .update({ status })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return dbToLitter(data as DbLitter);
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['litters'] });
      queryClient.invalidateQueries({ queryKey: ['litters', id] });
    },
  });
}

export function useDeleteLitterNew() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('litters')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['litters'] });
      queryClient.invalidateQueries({ queryKey: ['cat-weight-entries'] });
      queryClient.invalidateQueries({ queryKey: ['cat-litters'] });
      queryClient.invalidateQueries({ queryKey: ['litter-stats'] });
      queryClient.invalidateQueries({ queryKey: ['cat-matings'] });
    },
  });
}
