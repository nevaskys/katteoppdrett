CREATE TABLE public.cat_behaviour_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cat_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'behaviour' CHECK (kind IN ('heat', 'behaviour')),
  start_date date NOT NULL,
  end_date date,
  observed_time time,
  signs text[] NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX cat_behaviour_entries_cat_idx ON public.cat_behaviour_entries (cat_id, start_date DESC);
CREATE INDEX cat_behaviour_entries_user_idx ON public.cat_behaviour_entries (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cat_behaviour_entries TO authenticated;
GRANT ALL ON public.cat_behaviour_entries TO service_role;
ALTER TABLE public.cat_behaviour_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own behaviour entries: read" ON public.cat_behaviour_entries FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "Own behaviour entries: insert" ON public.cat_behaviour_entries FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND cat_id IN (SELECT c.id FROM public.cats c WHERE c.user_id = (select auth.uid())));
CREATE POLICY "Own behaviour entries: update" ON public.cat_behaviour_entries FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND cat_id IN (SELECT c.id FROM public.cats c WHERE c.user_id = (select auth.uid())));
CREATE POLICY "Own behaviour entries: delete" ON public.cat_behaviour_entries FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));
CREATE TRIGGER cat_behaviour_entries_updated_at BEFORE UPDATE ON public.cat_behaviour_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();