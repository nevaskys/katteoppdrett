CREATE TABLE public.stud_litters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  sire_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
  mother_name text NOT NULL,
  breeder text,
  birth_date date,
  kitten_count integer,
  notes text,
  offspring jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stud_litters_sire_id_idx ON public.stud_litters (sire_id);
CREATE INDEX stud_litters_user_id_idx ON public.stud_litters (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stud_litters TO authenticated;
GRANT ALL ON public.stud_litters TO service_role;
ALTER TABLE public.stud_litters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own stud litters" ON public.stud_litters FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own stud litters" ON public.stud_litters FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own stud litters" ON public.stud_litters FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own stud litters" ON public.stud_litters FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_stud_litters_updated_at BEFORE UPDATE ON public.stud_litters FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.kittens ADD COLUMN in_breeding boolean NOT NULL DEFAULT false;