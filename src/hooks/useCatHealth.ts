import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/lib/imageCompress';
import { HealthForm, healthFileName, healthPayload } from '@/lib/catHealth';

const BUCKET = 'cat-health-files';
const COLUMNS = 'id, kind, record_date, title, result, hd_left, hd_right, notes, files, chip_number, passport_number, remind_date';

export interface CatHealthRecord {
  id: string;
  kind: string;
  record_date: string | null;
  title: string;
  result: string | null;
  hd_left: string | null;
  hd_right: string | null;
  notes: string | null;
  files: string[];
  chip_number: string | null;
  passport_number: string | null;
  remind_date: string | null;
}

export function useCatHealthRecords(catId: string) {
  return useQuery({
    queryKey: ['cat-health', catId],
    queryFn: async (): Promise<CatHealthRecord[]> => {
      const { data, error } = await supabase.from('cat_health_records').select(COLUMNS).eq('cat_id', catId)
        .order('record_date', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).order('id');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Signed links to the attached files, keyed by storage path. */
export function useCatHealthFileUrls(records: CatHealthRecord[]) {
  const paths = records.flatMap((r) => r.files);
  return useQuery({
    queryKey: ['cat-health-files', paths.join('|')],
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

async function upload(userId: string, catId: string, file: File) {
  const prefix = `${userId}/${catId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-`;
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

/** Saves one record; new files are uploaded first and removed files are deleted after the row is saved. */
export function useSaveCatHealthRecord(catId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ form, keptFiles, removedFiles, newFiles }: { form: HealthForm; keptFiles: string[]; removedFiles: string[]; newFiles: File[] }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const added: string[] = [];
      try {
        for (const file of newFiles) added.push(await upload(user.id, catId, file));
        const payload = { ...healthPayload(form), files: [...keptFiles, ...added] };
        const { error } = form.id
          ? await supabase.from('cat_health_records').update(payload).eq('id', form.id).eq('cat_id', catId)
          : await supabase.from('cat_health_records').insert({ ...payload, cat_id: catId, user_id: user.id });
        if (error) throw error;
      } catch (error) {
        if (added.length) await supabase.storage.from(BUCKET).remove(added);
        throw error;
      }
      if (removedFiles.length) await supabase.storage.from(BUCKET).remove(removedFiles);
    },
    // A vaccine's reminder is a task, kept in step by the database.
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cat-health', catId] }); qc.invalidateQueries({ queryKey: ['tasks'] }); },
  });
}

export function useDeleteCatHealthRecord(catId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (record: CatHealthRecord) => {
      const { error } = await supabase.from('cat_health_records').delete().eq('id', record.id).eq('cat_id', catId);
      if (error) throw error;
      if (record.files.length) await supabase.storage.from(BUCKET).remove(record.files);
    },
    // A vaccine's reminder is a task, kept in step by the database.
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cat-health', catId] }); qc.invalidateQueries({ queryKey: ['tasks'] }); },
  });
}
