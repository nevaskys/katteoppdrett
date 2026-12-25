import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Judge {
  id: string;
  name: string;
  country?: string;
  organization?: string;
  notes?: string;
  createdAt: string;
}

export interface Show {
  id: string;
  name: string;
  location?: string;
  date?: string;
  organization?: string;
  notes?: string;
  createdAt: string;
}

export interface JudgingResult {
  sharedAccess?: boolean;
  updatedBy?: string;
  id: string;
  catId: string;
  judgeId?: string;
  showId?: string;
  date: string;
  result?: string;
  images: string[];
  ocrText?: string;
  structuredResult?: Record<string, unknown>;
  myRating?: number;
  notes?: string;
  createdAt: string;
  cat?: { id: string; name: string };
  judge?: { id: string; name: string };
  show?: { id: string; name: string; location?: string };
}

interface DbJudge {
  id: string;
  name: string;
  country: string | null;
  organization: string | null;
  notes: string | null;
  created_at: string;
}

interface DbShow {
  id: string;
  name: string;
  location: string | null;
  date: string | null;
  organization: string | null;
  notes: string | null;
  created_at: string;
}

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

interface DbJudgingResult {
  id: string;
  updated_by?: string | null;
  cat_id: string;
  judge_id: string | null;
  show_id: string | null;
  date: string;
  result: string | null;
  images: string[] | null;
  ocr_text: string | null;
  structured_result: Record<string, unknown> | null;
  my_rating: number | null;
  notes: string | null;
  created_at: string;
  cats?: { id: string; name: string };
  judges?: { id: string; name: string } | null;
  shows?: { id: string; name: string; location?: string | null } | null;
}

function dbToJudge(db: DbJudge): Judge {
  return {
    id: db.id,
    name: db.name,
    country: db.country || undefined,
    organization: db.organization || undefined,
    notes: db.notes || undefined,
    createdAt: db.created_at,
  };
}

function dbToShow(db: DbShow): Show {
  return {
    id: db.id,
    name: db.name,
    location: db.location || undefined,
    date: db.date || undefined,
    organization: db.organization || undefined,
    notes: db.notes || undefined,
    createdAt: db.created_at,
  };
}

function dbToJudgingResult(db: DbJudgingResult): JudgingResult {
  return {
    id: db.id,
    catId: db.cat_id,
    updatedBy: db.updated_by || undefined,
    judgeId: db.judge_id || undefined,
    showId: db.show_id || undefined,
    date: db.date,
    result: db.result || undefined,
    images: db.images || [],
    ocrText: db.ocr_text || undefined,
    structuredResult: db.structured_result || undefined,
    myRating: db.my_rating ?? undefined,
    notes: db.notes || undefined,
    createdAt: db.created_at,
    cat: db.cats ? { id: db.cats.id, name: db.cats.name } : undefined,
    judge: db.judges ? { id: db.judges.id, name: db.judges.name } : undefined,
    show: db.shows ? { id: db.shows.id, name: db.shows.name, location: db.shows.location || undefined } : undefined,
  };
}

// Judges hooks
export function useJudges() {
  return useQuery({
    queryKey: ['judges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('judges')
        .select('*')
        .order('name');
      if (error) throw error;
      return (data as DbJudge[]).map(dbToJudge);
    },
  });
}

export function useAddJudge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (judge: { name: string; country?: string; organization?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      const name = judge.name.trim().replace(/\s+/g, ' ');
      const { data: existing } = await supabase.from('judges').select('*').ilike('name', name);
      const match = (existing as DbJudge[] | null)?.find(j => j.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.toLowerCase());
      if (match) return dbToJudge(match);

      const { data, error } = await supabase
        .from('judges')
        .insert({ name, country: judge.country || null, organization: judge.organization || null, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return dbToJudge(data as DbJudge);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['judges'] }),
  });
}

// Shows hooks
export function useShows() {
  return useQuery({
    queryKey: ['shows'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shows')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return (data as DbShow[]).map(dbToShow);
    },
  });
}

export function useAddShow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (show: { name: string; location?: string; date?: string; organization?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      const showKey = (n: string) => n.toLowerCase().replace(/[^a-z0-9æøåäöü]/g, '');
      let existingQuery = supabase.from('shows').select('*');
      existingQuery = show.date ? existingQuery.eq('date', show.date) : existingQuery.is('date', null);
      const { data: existing } = await existingQuery;
      const match = (existing as DbShow[] | null)?.find(s => showKey(s.name) === showKey(show.name));
      if (match) return dbToShow(match);

      const { data, error } = await supabase
        .from('shows')
        .insert({ 
          name: show.name, 
          location: show.location || null, 
          date: show.date || null,
          organization: show.organization || null,
          user_id: user.id 
        })
        .select()
        .single();
      if (error) throw error;
      return dbToShow(data as DbShow);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shows'] }),
  });
}

// Judging Results hooks
export function useJudgingResults(catId?: string, options: { shared?: boolean } = {}) {
  return useQuery({
    queryKey: ['judging-results', catId, !!options.shared],
    queryFn: async () => {
      if (options.shared && catId) {
        const { data, error } = await supabase.rpc('read_shared_judging_results', { _cat_id: catId });
        if (error) throw error;
        return (data as unknown as DbJudgingResult[]).map(row => ({ ...dbToJudgingResult(row), sharedAccess: true }));
      }
      let query = supabase
        .from('judging_results')
        .select(`
          id, cat_id, judge_id, show_id, date, result, updated_by, ocr_text, structured_result, my_rating, notes, created_at, updated_at,
          cats:cat_id(id, name),
          judges:judge_id(id, name),
          shows:show_id(id, name, location)
        `)
        .order('date', { ascending: false });
      
      if (catId) {
        query = query.eq('cat_id', catId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return (data as unknown as DbJudgingResult[]).map(dbToJudgingResult);
    },
  });
}

export function useJudgingResult(id: string | undefined) {
  return useQuery({
    queryKey: ['judging-results', 'detail', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('judging_results')
        .select(`
          *,
          cats:cat_id(id, name),
          judges:judge_id(id, name),
          shows:show_id(id, name, location)
        `)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (data) return dbToJudgingResult(data as DbJudgingResult);
      const { data: shared, error: sharedError } = await supabase.rpc('read_shared_judging_results', { _result_id: id });
      if (sharedError) throw sharedError;
      const rows = shared as unknown as DbJudgingResult[];
      return rows[0] ? { ...dbToJudgingResult(rows[0]), sharedAccess: true } : null;
    },
    enabled: !!id,
  });
}

export function useAddJudgingResult(options: { shared?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (result: {
      catId: string;
      judgeId?: string;
      showId?: string;
      date: string;
      result?: string;
      images?: string[];
      ocrText?: string;
      structuredResult?: Json;
      myRating?: number;
      notes?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      if (options.shared) return saveSharedJudgingResult(result);

      const { data, error } = await supabase
        .from('judging_results')
        .insert([{
          cat_id: result.catId,
          judge_id: result.judgeId || null,
          show_id: result.showId || null,
          date: result.date,
          result: result.result || null,
          images: result.images || [],
          ocr_text: result.ocrText || null,
          structured_result: result.structuredResult || null,
          my_rating: result.myRating ?? null,
          notes: result.notes || null,
          user_id: user.id,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['judging-results'] });
    },
  });
}

export function useUpdateJudgingResult(options: { shared?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (result: {
      id: string;
      catId: string;
      judgeId?: string;
      showId?: string;
      date: string;
      result?: string;
      images?: string[];
      ocrText?: string;
      structuredResult?: Json;
      myRating?: number;
      notes?: string;
    }) => {
      if (options.shared) return saveSharedJudgingResult(result);

      const { data, error } = await supabase
        .from('judging_results')
        .update({
          cat_id: result.catId,
          judge_id: result.judgeId || null,
          show_id: result.showId || null,
          date: result.date,
          result: result.result || null,
          images: result.images || [],
          ocr_text: result.ocrText || null,
          structured_result: result.structuredResult as Json || null,
          my_rating: result.myRating ?? null,
          notes: result.notes || null,
        })
        .eq('id', result.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, result) => {
      queryClient.invalidateQueries({ queryKey: ['judging-results'] });
      queryClient.invalidateQueries({ queryKey: ['judging-results', 'detail', result.id] });
    },
  });
}

export function useDeleteJudgingResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('judging_results')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['judging-results'] });
    },
  });
}

interface SharedResultInput {
  id?: string; catId: string; judgeId?: string; showId?: string; date: string; result?: string;
  images?: string[]; ocrText?: string; structuredResult?: Json; myRating?: number; notes?: string;
}

async function saveSharedJudgingResult(result: SharedResultInput) {
  const { data, error } = await supabase.rpc('save_shared_judging_result', {
    _cat_id: result.catId, _date: result.date, _id: result.id || null,
    _judge_id: result.judgeId || null, _show_id: result.showId || null,
    _result: result.result || null, _images: result.images || [], _ocr_text: result.ocrText || null,
    _structured_result: result.structuredResult || null, _my_rating: result.myRating ?? null, _notes: result.notes || null,
  });
  if (error) throw error;
  return data as unknown as DbJudgingResult;
}
