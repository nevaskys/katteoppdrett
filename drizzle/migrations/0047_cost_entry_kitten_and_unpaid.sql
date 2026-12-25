ALTER TABLE public.cost_entries
  ADD COLUMN kitten_id uuid REFERENCES public.kittens(id) ON DELETE SET NULL,
  ADD COLUMN is_unpaid boolean NOT NULL DEFAULT false;

CREATE INDEX cost_entries_kitten_id_idx ON public.cost_entries (kitten_id) WHERE kitten_id IS NOT NULL;

CREATE POLICY "Cost tags must reference an owned kitten" ON public.cost_entries
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (kitten_id IS NULL OR EXISTS (
    SELECT 1 FROM public.kittens k WHERE k.id = cost_entries.kitten_id AND k.user_id = (SELECT auth.uid())));

CREATE POLICY "Updated cost tags must reference an owned kitten" ON public.cost_entries
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (kitten_id IS NULL OR EXISTS (
    SELECT 1 FROM public.kittens k WHERE k.id = cost_entries.kitten_id AND k.user_id = (SELECT auth.uid())));