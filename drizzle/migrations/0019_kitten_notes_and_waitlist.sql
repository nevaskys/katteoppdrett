CREATE TABLE public.kitten_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kitten_id uuid NOT NULL REFERENCES public.kittens(id) ON DELETE CASCADE,
  note_date date NOT NULL DEFAULT CURRENT_DATE,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX kitten_notes_kitten_id_idx ON public.kitten_notes (kitten_id, note_date DESC);
CREATE INDEX kitten_notes_user_id_idx ON public.kitten_notes (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kitten_notes TO authenticated;
GRANT ALL ON public.kitten_notes TO service_role;
ALTER TABLE public.kitten_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read own kitten notes" ON public.kitten_notes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add notes to own kittens" ON public.kitten_notes FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND kitten_id IN (SELECT k.id FROM public.kittens k WHERE k.user_id = (select auth.uid())));
CREATE POLICY "Owners update own kitten notes" ON public.kitten_notes FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete own kitten notes" ON public.kitten_notes FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.waitlist_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  contact text,
  wishes text,
  joined_date date NOT NULL DEFAULT CURRENT_DATE,
  litter_id uuid REFERENCES public.litters(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX waitlist_entries_user_id_idx ON public.waitlist_entries (user_id, joined_date);
CREATE INDEX waitlist_entries_litter_id_idx ON public.waitlist_entries (litter_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.waitlist_entries TO authenticated;
GRANT ALL ON public.waitlist_entries TO service_role;
ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read own waitlist" ON public.waitlist_entries FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add to own waitlist" ON public.waitlist_entries FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND (litter_id IS NULL OR litter_id IN (SELECT l.id FROM public.litters l WHERE l.user_id = (select auth.uid()))));
CREATE POLICY "Owners update own waitlist" ON public.waitlist_entries FOR UPDATE TO authenticated USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND (litter_id IS NULL OR litter_id IN (SELECT l.id FROM public.litters l WHERE l.user_id = (select auth.uid()))));
CREATE POLICY "Owners delete own waitlist" ON public.waitlist_entries FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE TRIGGER update_waitlist_entries_updated_at BEFORE UPDATE ON public.waitlist_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();