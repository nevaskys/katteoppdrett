import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/lib/imageCompress';

const BUCKET = 'kitten-photos';

/** Stored value is a storage path; older rows may hold a data URL or absolute URL. */
const isInline = (value: string) => value.startsWith('data:') || value.startsWith('http');

export interface KittenPhoto {
  /** The value stored in kittens.images */
  key: string;
  url: string;
}

/** Resolves every kitten's stored photos to displayable URLs, keyed by kitten id. */
export function useKittenPhotos(kittens: { id: string; images: string[] | null }[]) {
  const signature = kittens.map((k) => `${k.id}:${(k.images ?? []).map((i) => i.slice(-40)).join(',')}`).join('|');
  return useQuery({
    queryKey: ['kitten-photos', signature],
    enabled: kittens.length > 0,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const paths = kittens.flatMap((k) => (k.images ?? []).filter((i) => !isInline(i)));
      const signed = new Map<string, string>();
      if (paths.length) {
        const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
        if (error) throw error;
        for (const item of data ?? []) if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
      }
      const result: Record<string, KittenPhoto[]> = {};
      for (const k of kittens) {
        result[k.id] = (k.images ?? [])
          .map((key) => ({ key, url: isInline(key) ? key : signed.get(key) ?? '' }))
          .filter((p) => p.url);
      }
      return result;
    },
  });
}

async function currentImages(kittenId: string): Promise<string[]> {
  const { data, error } = await supabase.from('kittens').select('images').eq('id', kittenId).single();
  if (error) throw error;
  return data.images ?? [];
}

/** Uploads photos to the caller's own folder and appends them to the kitten; touches only `images`. */
export function useAddKittenPhotos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kittenId, files }: { kittenId: string; files: File[] }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const added: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImage(file, 1600, 0.8);
        const blob = await (await fetch(dataUrl)).blob();
        const path = `${user.id}/${kittenId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
        if (error) throw error;
        added.push(path);
      }
      if (!added.length) throw new Error('No images');
      const images = [...(await currentImages(kittenId)), ...added];
      const { error } = await supabase.from('kittens').update({ images }).eq('id', kittenId);
      if (error) throw error;
      return added.length;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kittens'] }),
  });
}

export function useRemoveKittenPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kittenId, key }: { kittenId: string; key: string }) => {
      const images = (await currentImages(kittenId)).filter((i) => i !== key);
      const { error } = await supabase.from('kittens').update({ images }).eq('id', kittenId);
      if (error) throw error;
      if (!isInline(key)) await supabase.storage.from(BUCKET).remove([key]);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kittens'] }),
  });
}
