import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/lib/imageCompress';
import { healthFileName } from '@/lib/catHealth';
import {
  insurancePayload, insuranceSaveError, type InsuranceCost, type InsuranceForm, type InsurancePolicy, type InsuranceScope,
  type InsuranceSuggestion, type InsuranceTerms,
} from '@/lib/insurance';

const BUCKET = 'insurance-files';
const COLUMNS =
  'id, scope, cat_id, litter_id, kitten_id, company, policyholder, insurance_type, vet_cover, life_cover, breeding_cover, hidden_defects_cover, deductible, premium, premium_period, start_date, waiting_days, renewal_date, end_date, breeding_change_date, breeding_change_note, reservations, limitations, notes, files';

export interface InsuranceTarget { scope: InsuranceScope; catId?: string; litterId?: string; kittenId?: string; name: string }
export type InsuranceFilter = { catId: string } | { litterId: string } | undefined;

/** The breeder's insurances: all of them, one cat's, or one litter's with its kittens'. */
export function useInsurancePolicies(filter?: InsuranceFilter, enabled = true) {
  const key = filter ? ('catId' in filter ? `cat:${filter.catId}` : `litter:${filter.litterId}`) : 'all';
  return useQuery({
    queryKey: ['insurance', key],
    enabled,
    queryFn: async (): Promise<InsurancePolicy[]> => {
      let query = supabase.from('insurance_policies').select(COLUMNS);
      if (filter && 'catId' in filter) query = query.eq('cat_id', filter.catId);
      if (filter && 'litterId' in filter) query = query.eq('litter_id', filter.litterId);
      const { data, error } = await query.order('created_at', { ascending: false }).order('id');
      if (error) throw error;
      return data ?? [];
    },
  });
}

async function upload(userId: string, folder: string, file: File) {
  const prefix = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-`;
  if (file.type.startsWith('image/')) {
    const blob = await (await fetch(await compressImage(file, 2000, 0.85))).blob();
    const path = `${prefix}${healthFileName(file.name.replace(/\.[^.]+$/, ''))}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
    if (error) throw error;
    return path;
  }
  const path = `${prefix}${healthFileName(file.name)}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf' });
  if (error) throw error;
  return path;
}

function useRefresh() {
  const qc = useQueryClient();
  // Reminders are tasks kept in step by the database.
  return () => { qc.invalidateQueries({ queryKey: ['insurance'] }); qc.invalidateQueries({ queryKey: ['tasks'] }); };
}

export function useSaveInsurancePolicy(target: InsuranceTarget) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async ({ form, keptFiles, removedFiles, newFiles }: { form: InsuranceForm; keptFiles: string[]; removedFiles: string[]; newFiles: File[] }) => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error(insuranceSaveError(authError, 'session'));
      const added: string[] = [];
      let step: 'file' | 'policy' = 'file';
      try {
        for (const file of newFiles) added.push(await upload(user.id, 'bevis', file));
        step = 'policy';
        const payload = { ...insurancePayload(form), files: [...keptFiles, ...added] };
        const { error } = form.id
          ? await supabase.from('insurance_policies').update(payload).eq('id', form.id).select('id').single()
          : await supabase.from('insurance_policies').insert({
              ...payload, user_id: user.id, scope: target.scope,
              cat_id: target.catId ?? null, litter_id: target.litterId ?? null, kitten_id: target.kittenId ?? null,
            }).select('id').single();
        if (error) throw error;
      } catch (error) {
        // Cleanup must not hide the original reason saving failed.
        if (added.length) await supabase.storage.from(BUCKET).remove(added).catch(() => undefined);
        throw new Error(insuranceSaveError(error, step));
      }
      if (removedFiles.length) await supabase.storage.from(BUCKET).remove(removedFiles);
    },
    onSuccess: refresh,
  });
}

export function useDeleteInsurancePolicy() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (policy: InsurancePolicy) => {
      const { data: terms, error: termsError } = await supabase.from('insurance_terms').select('files').eq('policy_id', policy.id);
      if (termsError) throw termsError;
      const { error } = await supabase.from('insurance_policies').delete().eq('id', policy.id);
      if (error) throw error;
      const files = [...policy.files, ...(terms ?? []).flatMap((t) => t.files)];
      if (files.length) await supabase.storage.from(BUCKET).remove(files);
    },
    onSuccess: refresh,
  });
}

export function useInsuranceTerms(policyId: string, enabled = true) {
  return useQuery({
    queryKey: ['insurance', 'terms', policyId],
    enabled,
    queryFn: async (): Promise<InsuranceTerms[]> => {
      const { data, error } = await supabase.from('insurance_terms').select('id, policy_id, label, valid_from, files, notes, created_at')
        .eq('policy_id', policyId).order('valid_from', { ascending: false }).order('created_at', { ascending: false }).order('id');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** A new upload of the terms is always a new version; earlier versions are left as they are. */
export function useAddInsuranceTerms(policyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ label, validFrom, notes, files }: { label: string; validFrom: string; notes: string; files: File[] }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const added: string[] = [];
      try {
        for (const file of files) added.push(await upload(user.id, 'vilkar', file));
        const { error } = await supabase.from('insurance_terms').insert({
          policy_id: policyId, user_id: user.id, label: label.trim(), valid_from: validFrom, notes: notes.trim() || null, files: added,
        });
        if (error) throw error;
      } catch (error) {
        if (added.length) await supabase.storage.from(BUCKET).remove(added);
        throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance', 'terms', policyId] }),
  });
}

export function useDeleteInsuranceTerms(policyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (terms: InsuranceTerms) => {
      const { error } = await supabase.from('insurance_terms').delete().eq('id', terms.id);
      if (error) throw error;
      if (terms.files.length) await supabase.storage.from(BUCKET).remove(terms.files);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['insurance', 'terms', policyId] }),
  });
}

/** Signed links to attached files, keyed by storage path. */
export function useInsuranceFileUrls(paths: string[]) {
  return useQuery({
    queryKey: ['insurance', 'files', paths.join('|')],
    enabled: paths.length > 0,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
      if (error) throw error;
      const urls: Record<string, string> = {};
      for (const item of data ?? []) if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
      return urls;
    },
  });
}

/** Economy entries that are linked to an insurance. */
export function useInsuranceCosts(enabled = true) {
  return useQuery({
    queryKey: ['cost-entries', 'insurance'],
    enabled,
    queryFn: async (): Promise<InsuranceCost[]> => {
      const rows: InsuranceCost[] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await supabase.from('cost_entries').select('id, insurance_policy_id, amount, direction, category, is_unpaid')
          .not('insurance_policy_id', 'is', null).order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!data.length) return rows;
        rows.push(...data);
        offset += data.length;
      }
    },
  });
}

const dataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

/** Asks the document reader for suggestions; nothing is saved by this. */
export function useReadInsuranceDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File): Promise<InsuranceSuggestion & { comment?: string | null }> => {
      const isPdf = file.type === 'application/pdf';
      if (isPdf && file.size > 8 * 1024 * 1024) throw new Error('PDF-en er for stor til å leses automatisk (maks 8 MB). Du kan fortsatt legge den ved og fylle inn selv.');
      const body = isPdf ? { fileData: await dataUrl(file) } : { imageData: await compressImage(file, 2000, 0.85) };
      const { data, error } = await supabase.functions.invoke('parse-insurance', { body });
      if (error) throw new Error('Kunne ikke lese dokumentet. Prøv igjen, eller fyll inn selv.');
      if (!data?.success) throw new Error(data?.error || 'Kunne ikke lese dokumentet.');
      return data.data;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['ai-quota'] }),
  });
}
