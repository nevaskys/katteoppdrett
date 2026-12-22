CREATE TABLE public.insurance_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  scope text NOT NULL CHECK (scope IN ('cat','litter','kitten')),
  cat_id uuid REFERENCES public.cats(id) ON DELETE CASCADE,
  litter_id uuid REFERENCES public.litters(id) ON DELETE CASCADE,
  kitten_id uuid REFERENCES public.kittens(id) ON DELETE CASCADE,
  company text NOT NULL,
  policyholder text,
  insurance_type text,
  vet_cover text,
  life_cover text,
  breeding_cover text,
  hidden_defects_cover text,
  deductible text,
  premium numeric CHECK (premium IS NULL OR premium >= 0),
  premium_period text NOT NULL DEFAULT 'year' CHECK (premium_period IN ('year','month','once')),
  start_date date,
  waiting_days integer CHECK (waiting_days IS NULL OR waiting_days BETWEEN 0 AND 3650),
  renewal_date date,
  end_date date,
  breeding_change_date date,
  breeding_change_note text,
  reservations text,
  limitations text,
  notes text,
  files text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT insurance_policies_target_check CHECK (
    (scope = 'cat' AND cat_id IS NOT NULL AND litter_id IS NULL AND kitten_id IS NULL) OR
    (scope = 'litter' AND litter_id IS NOT NULL AND cat_id IS NULL AND kitten_id IS NULL) OR
    (scope = 'kitten' AND kitten_id IS NOT NULL AND litter_id IS NOT NULL AND cat_id IS NULL)
  )
);
CREATE INDEX insurance_policies_user_idx ON public.insurance_policies (user_id, created_at DESC);
CREATE INDEX insurance_policies_cat_idx ON public.insurance_policies (cat_id);
CREATE INDEX insurance_policies_litter_idx ON public.insurance_policies (litter_id);
CREATE INDEX insurance_policies_kitten_idx ON public.insurance_policies (kitten_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.insurance_policies TO authenticated;
GRANT ALL ON public.insurance_policies TO service_role;
ALTER TABLE public.insurance_policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Insurance: read own" ON public.insurance_policies FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Insurance: add own" ON public.insurance_policies FOR INSERT TO authenticated WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (cat_id IS NULL OR EXISTS (SELECT 1 FROM public.cats c WHERE c.id = cat_id AND c.user_id = (SELECT auth.uid())))
  AND (litter_id IS NULL OR EXISTS (SELECT 1 FROM public.litters l WHERE l.id = litter_id AND l.user_id = (SELECT auth.uid())))
  AND (kitten_id IS NULL OR EXISTS (SELECT 1 FROM public.kittens k WHERE k.id = kitten_id AND k.litter_id = insurance_policies.litter_id AND k.user_id = (SELECT auth.uid())))
);
CREATE POLICY "Insurance: edit own" ON public.insurance_policies FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (cat_id IS NULL OR EXISTS (SELECT 1 FROM public.cats c WHERE c.id = cat_id AND c.user_id = (SELECT auth.uid())))
  AND (litter_id IS NULL OR EXISTS (SELECT 1 FROM public.litters l WHERE l.id = litter_id AND l.user_id = (SELECT auth.uid())))
  AND (kitten_id IS NULL OR EXISTS (SELECT 1 FROM public.kittens k WHERE k.id = kitten_id AND k.litter_id = insurance_policies.litter_id AND k.user_id = (SELECT auth.uid())))
);
CREATE POLICY "Insurance: delete own" ON public.insurance_policies FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE TRIGGER update_insurance_policies_updated_at BEFORE UPDATE ON public.insurance_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Terms are versioned: a row is never changed, a new upload is a new version.
CREATE TABLE public.insurance_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  policy_id uuid NOT NULL REFERENCES public.insurance_policies(id) ON DELETE CASCADE,
  label text NOT NULL,
  valid_from date NOT NULL,
  files text[] NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX insurance_terms_policy_idx ON public.insurance_terms (policy_id, valid_from DESC);
CREATE INDEX insurance_terms_user_idx ON public.insurance_terms (user_id);
GRANT SELECT, INSERT, DELETE ON public.insurance_terms TO authenticated;
GRANT ALL ON public.insurance_terms TO service_role;
ALTER TABLE public.insurance_terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Insurance terms: read own" ON public.insurance_terms FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Insurance terms: add own" ON public.insurance_terms FOR INSERT TO authenticated WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (SELECT 1 FROM public.insurance_policies p WHERE p.id = policy_id AND p.user_id = (SELECT auth.uid()))
);
CREATE POLICY "Insurance terms: delete own" ON public.insurance_terms FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Insurance files: read own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'insurance-files' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Insurance files: upload own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'insurance-files' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Insurance files: delete own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'insurance-files' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

-- Economy entries can point at the insurance they belong to.
ALTER TABLE public.cost_entries ADD COLUMN insurance_policy_id uuid REFERENCES public.insurance_policies(id) ON DELETE SET NULL;
CREATE INDEX cost_entries_insurance_policy_idx ON public.cost_entries (insurance_policy_id);
CREATE POLICY "Cost tags must reference an owned insurance" ON public.cost_entries AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (insurance_policy_id IS NULL OR EXISTS (SELECT 1 FROM public.insurance_policies p WHERE p.id = insurance_policy_id AND p.user_id = (SELECT auth.uid())));
CREATE POLICY "Updated cost tags must reference an owned insurance" ON public.cost_entries AS RESTRICTIVE FOR UPDATE TO authenticated USING (true)
  WITH CHECK (insurance_policy_id IS NULL OR EXISTS (SELECT 1 FROM public.insurance_policies p WHERE p.id = insurance_policy_id AND p.user_id = (SELECT auth.uid())));

-- Automatic reminders live in tasks; auto_kind says which reminder, checked_ids which kittens are ticked off.
ALTER TABLE public.tasks
  ADD COLUMN insurance_policy_id uuid REFERENCES public.insurance_policies(id) ON DELETE CASCADE,
  ADD COLUMN auto_kind text,
  ADD COLUMN checked_ids uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE public.tasks ADD CONSTRAINT tasks_insurance_kind_key UNIQUE (insurance_policy_id, auto_kind);
CREATE UNIQUE INDEX tasks_litter_auto_kind_key ON public.tasks (related_litter_id, auto_kind)
  WHERE auto_kind IS NOT NULL AND insurance_policy_id IS NULL;

CREATE OR REPLACE FUNCTION public.sync_insurance_reminders()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  target text;
  r record;
BEGIN
  IF NEW.scope = 'cat' THEN SELECT name INTO target FROM public.cats WHERE id = NEW.cat_id;
  ELSIF NEW.scope = 'kitten' THEN
    SELECT coalesce(nullif(k.name, ''), 'kattunge') || ' (' || l.name || ')' INTO target
    FROM public.kittens k JOIN public.litters l ON l.id = k.litter_id WHERE k.id = NEW.kitten_id;
  ELSE SELECT name INTO target FROM public.litters WHERE id = NEW.litter_id;
  END IF;

  FOR r IN
    SELECT * FROM (VALUES
      ('renewal', NEW.renewal_date, CASE WHEN TG_OP = 'UPDATE' THEN OLD.renewal_date END, 30,
        'Forsikring fornyes ' || to_char(NEW.renewal_date, 'DD.MM.YYYY')),
      ('expiry', NEW.end_date, CASE WHEN TG_OP = 'UPDATE' THEN OLD.end_date END, 30,
        'Forsikring utløper ' || to_char(NEW.end_date, 'DD.MM.YYYY')),
      ('waiting', NEW.start_date + NEW.waiting_days, CASE WHEN TG_OP = 'UPDATE' THEN OLD.start_date + OLD.waiting_days END, 0,
        'Karenstid over ' || to_char(NEW.start_date + NEW.waiting_days, 'DD.MM.YYYY')),
      ('breeding', NEW.breeding_change_date, CASE WHEN TG_OP = 'UPDATE' THEN OLD.breeding_change_date END, 30,
        'Endring i avlsforsikring ' || to_char(NEW.breeding_change_date, 'DD.MM.YYYY'))
    ) AS v(kind, due, old_due, lead_days, label)
  LOOP
    IF r.due IS NULL THEN
      DELETE FROM public.tasks WHERE insurance_policy_id = NEW.id AND auto_kind = r.kind AND status IS DISTINCT FROM 'completed';
    ELSIF TG_OP = 'INSERT' OR r.due IS DISTINCT FROM r.old_due OR NEW.company IS DISTINCT FROM OLD.company THEN
      INSERT INTO public.tasks (user_id, title, due_date, status, related_cat_id, related_litter_id, insurance_policy_id, auto_kind)
      VALUES (NEW.user_id, r.label || ' – ' || NEW.company || coalesce(' – ' || target, ''), r.due - r.lead_days, 'pending',
              NEW.cat_id, NEW.litter_id, NEW.id, r.kind)
      ON CONFLICT (insurance_policy_id, auto_kind) DO UPDATE
        SET title = EXCLUDED.title,
            due_date = CASE WHEN r.due IS DISTINCT FROM r.old_due THEN EXCLUDED.due_date ELSE public.tasks.due_date END,
            status = CASE WHEN r.due IS DISTINCT FROM r.old_due THEN 'pending' ELSE public.tasks.status END;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
CREATE TRIGGER sync_insurance_reminders AFTER INSERT OR UPDATE ON public.insurance_policies
  FOR EACH ROW EXECUTE FUNCTION public.sync_insurance_reminders();

-- A born litter gets a reminder at five weeks (individual insurance) and at delivery.
-- Runs as definer so a foster home registering the birth still creates the breeder's reminders.
CREATE OR REPLACE FUNCTION public.sync_litter_insurance_tasks()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_delivery date;
  old_delivery date;
  old_birth date;
BEGIN
  IF NEW.birth_date IS NULL THEN RETURN NEW; END IF;
  new_delivery := CASE WHEN NEW.deadline_dates->>'delivery' ~ '^\d{4}-\d{2}-\d{2}$'
    THEN (NEW.deadline_dates->>'delivery')::date ELSE NEW.birth_date + 98 END;
  IF TG_OP = 'UPDATE' THEN
    old_birth := OLD.birth_date;
    old_delivery := CASE WHEN OLD.deadline_dates->>'delivery' ~ '^\d{4}-\d{2}-\d{2}$'
      THEN (OLD.deadline_dates->>'delivery')::date ELSE OLD.birth_date + 98 END;
  END IF;
  IF old_birth IS NULL THEN
    INSERT INTO public.tasks (user_id, title, due_date, status, related_litter_id, auto_kind)
    VALUES
      (NEW.user_id, 'Vurder individuell forsikring av kattungene – ' || NEW.name, NEW.birth_date + 35, 'pending', NEW.id, 'litter_insurance'),
      (NEW.user_id, 'Forsikring ved levering – ' || NEW.name, new_delivery, 'pending', NEW.id, 'litter_delivery_insurance')
    ON CONFLICT DO NOTHING;
  ELSE
    -- Follow a changed date only while the breeder has not moved the reminder herself.
    UPDATE public.tasks SET due_date = NEW.birth_date + 35
      WHERE related_litter_id = NEW.id AND auto_kind = 'litter_insurance' AND insurance_policy_id IS NULL
        AND status IS DISTINCT FROM 'completed' AND due_date = old_birth + 35 AND NEW.birth_date <> old_birth;
    UPDATE public.tasks SET due_date = new_delivery
      WHERE related_litter_id = NEW.id AND auto_kind = 'litter_delivery_insurance' AND insurance_policy_id IS NULL
        AND status IS DISTINCT FROM 'completed' AND due_date = old_delivery AND new_delivery <> old_delivery;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_litter_insurance_tasks() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sync_litter_insurance_tasks AFTER INSERT OR UPDATE OF birth_date, deadline_dates ON public.litters
  FOR EACH ROW EXECUTE FUNCTION public.sync_litter_insurance_tasks();

-- Litters already born get the reminders that still lie ahead.
INSERT INTO public.tasks (user_id, title, due_date, status, related_litter_id, auto_kind)
SELECT l.user_id, 'Vurder individuell forsikring av kattungene – ' || l.name, l.birth_date + 35, 'pending', l.id, 'litter_insurance'
FROM public.litters l WHERE l.birth_date IS NOT NULL AND l.birth_date + 35 >= current_date
ON CONFLICT DO NOTHING;
INSERT INTO public.tasks (user_id, title, due_date, status, related_litter_id, auto_kind)
SELECT l.user_id, 'Forsikring ved levering – ' || l.name,
  CASE WHEN l.deadline_dates->>'delivery' ~ '^\d{4}-\d{2}-\d{2}$' THEN (l.deadline_dates->>'delivery')::date ELSE l.birth_date + 98 END,
  'pending', l.id, 'litter_delivery_insurance'
FROM public.litters l WHERE l.birth_date IS NOT NULL
  AND CASE WHEN l.deadline_dates->>'delivery' ~ '^\d{4}-\d{2}-\d{2}$' THEN (l.deadline_dates->>'delivery')::date ELSE l.birth_date + 98 END >= current_date
ON CONFLICT DO NOTHING;