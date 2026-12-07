CREATE TABLE public.cat_weight_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 cat_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
 entry_date date NOT NULL,
 weight_kg numeric(7,3) CHECK (weight_kg > 0),
 notes text,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT cat_weight_entry_content CHECK (weight_kg IS NOT NULL OR length(trim(coalesce(notes, ''))) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cat_weight_entries TO authenticated;
GRANT ALL ON public.cat_weight_entries TO service_role;
ALTER TABLE public.cat_weight_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own cat weights" ON public.cat_weight_entries FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Insert own cat weights" ON public.cat_weight_entries FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.cats WHERE cats.id = cat_id AND cats.user_id = auth.uid()));
CREATE POLICY "Update own cat weights" ON public.cat_weight_entries FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.cats WHERE cats.id = cat_id AND cats.user_id = auth.uid()));
CREATE POLICY "Delete own cat weights" ON public.cat_weight_entries FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX cat_weight_entries_cat_date_idx ON public.cat_weight_entries(cat_id, entry_date DESC);