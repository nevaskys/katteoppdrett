CREATE TABLE public.mating_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  cat_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
  partner_cat_id uuid REFERENCES public.cats(id) ON DELETE SET NULL,
  partner_name text NOT NULL DEFAULT '',
  mating_date date,
  mating_date_to date,
  result text NOT NULL DEFAULT 'pending' CHECK (result IN ('pending','pregnant','not_pregnant')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mating_attempts_user_id_idx ON public.mating_attempts (user_id);
CREATE INDEX mating_attempts_cat_id_idx ON public.mating_attempts (cat_id);
CREATE INDEX mating_attempts_partner_cat_id_idx ON public.mating_attempts (partner_cat_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mating_attempts TO authenticated;
GRANT ALL ON public.mating_attempts TO service_role;
ALTER TABLE public.mating_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own mating attempts" ON public.mating_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own mating attempts" ON public.mating_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own mating attempts" ON public.mating_attempts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own mating attempts" ON public.mating_attempts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_mating_attempts_updated_at BEFORE UPDATE ON public.mating_attempts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();