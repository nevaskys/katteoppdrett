CREATE TABLE public.cat_health_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cat_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('dna', 'hd', 'vaccination', 'other')),
  record_date date,
  title text NOT NULL,
  result text,
  hd_left text,
  hd_right text,
  notes text,
  files text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cat_health_records_cat_id_idx ON public.cat_health_records (cat_id, record_date DESC);
CREATE INDEX cat_health_records_user_id_idx ON public.cat_health_records (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cat_health_records TO authenticated;
GRANT ALL ON public.cat_health_records TO service_role;
ALTER TABLE public.cat_health_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own health records: read" ON public.cat_health_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own health records: insert" ON public.cat_health_records FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.cats c WHERE c.id = cat_id AND c.user_id = auth.uid()));
CREATE POLICY "Own health records: update" ON public.cat_health_records FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.cats c WHERE c.id = cat_id AND c.user_id = auth.uid()));
CREATE POLICY "Own health records: delete" ON public.cat_health_records FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_cat_health_records_updated_at BEFORE UPDATE ON public.cat_health_records
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Cat health files: read own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'cat-health-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Cat health files: upload own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'cat-health-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Cat health files: delete own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'cat-health-files' AND (storage.foldername(name))[1] = auth.uid()::text);