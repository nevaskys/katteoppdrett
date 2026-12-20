CREATE TABLE public.foster_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  what text NOT NULL,
  action text NOT NULL CHECK (action IN ('added', 'edited')),
  target_id uuid NOT NULL,
  cat_id uuid,
  litter_id uuid,
  kitten_id uuid,
  title text,
  litter_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, actor_id, what, target_id)
);
CREATE INDEX foster_activity_owner_idx ON public.foster_activity (owner_id, created_at DESC);
GRANT SELECT, DELETE ON public.foster_activity TO authenticated;
GRANT ALL ON public.foster_activity TO service_role;
ALTER TABLE public.foster_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read foster activity" ON public.foster_activity FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()));
CREATE POLICY "Owners clear foster activity" ON public.foster_activity FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()));

-- Written only here: what someone other than the breeder added or changed on the breeder's rows.
CREATE FUNCTION public.log_foster_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  actor uuid := auth.uid();
  v_what text; v_cat uuid; v_litter uuid; v_kitten uuid; v_title text; v_litter_name text;
BEGIN
  IF actor IS NULL OR actor = NEW.user_id THEN RETURN NEW; END IF;
  -- A save that changed nothing is not news.
  IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) - 'updated_at' - 'updated_by') = (to_jsonb(OLD) - 'updated_at' - 'updated_by') THEN RETURN NEW; END IF;

  IF TG_TABLE_NAME = 'kittens' THEN
    v_kitten := NEW.id; v_litter := NEW.litter_id; v_title := nullif(btrim(NEW.name), '');
    v_what := CASE
      WHEN TG_OP = 'INSERT' THEN 'kitten'
      WHEN NEW.weight_log IS DISTINCT FROM OLD.weight_log OR NEW.birth_weight IS DISTINCT FROM OLD.birth_weight THEN 'kitten_weight'
      WHEN NEW.images IS DISTINCT FROM OLD.images THEN 'kitten_photo'
      WHEN NEW.status IS DISTINCT FROM OLD.status OR NEW.complication_type IS DISTINCT FROM OLD.complication_type THEN 'kitten_status'
      ELSE 'kitten' END;
  ELSIF TG_TABLE_NAME = 'litters' THEN
    v_litter := NEW.id; v_cat := NEW.mother_id; v_title := NEW.name;
    v_what := CASE
      WHEN TG_OP = 'INSERT' THEN 'litter'
      WHEN NEW.mother_weight_log IS DISTINCT FROM OLD.mother_weight_log THEN 'mother_weight'
      WHEN NEW.birth_log IS DISTINCT FROM OLD.birth_log THEN 'birth_log'
      ELSE 'litter' END;
  ELSIF TG_TABLE_NAME = 'kitten_notes' THEN
    v_kitten := NEW.kitten_id; v_what := 'kitten_note';
    SELECT k.litter_id, nullif(btrim(k.name), '') INTO v_litter, v_title FROM public.kittens k WHERE k.id = NEW.kitten_id;
  ELSE
    v_cat := NEW.cat_id;
    v_what := CASE WHEN TG_TABLE_NAME = 'cat_weight_entries' THEN 'cat_weight' ELSE 'cat_behaviour' END;
    SELECT c.name INTO v_title FROM public.cats c WHERE c.id = NEW.cat_id;
  END IF;
  IF v_litter IS NOT NULL AND TG_TABLE_NAME <> 'litters' THEN
    SELECT l.name INTO v_litter_name FROM public.litters l WHERE l.id = v_litter;
  END IF;

  INSERT INTO public.foster_activity (owner_id, actor_id, what, action, target_id, cat_id, litter_id, kitten_id, title, litter_name)
  VALUES (NEW.user_id, actor, v_what, CASE WHEN TG_OP = 'INSERT' THEN 'added' ELSE 'edited' END, NEW.id, v_cat, v_litter, v_kitten, v_title, v_litter_name)
  ON CONFLICT (owner_id, actor_id, what, target_id)
  DO UPDATE SET created_at = now(), title = excluded.title, litter_name = excluded.litter_name;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_foster_activity() FROM public, anon, authenticated;

CREATE TRIGGER z_log_foster_activity AFTER INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.log_foster_activity();
CREATE TRIGGER z_log_foster_activity AFTER INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.log_foster_activity();
CREATE TRIGGER z_log_foster_activity AFTER INSERT OR UPDATE ON public.kitten_notes FOR EACH ROW EXECUTE FUNCTION public.log_foster_activity();
CREATE TRIGGER z_log_foster_activity AFTER INSERT OR UPDATE ON public.cat_weight_entries FOR EACH ROW EXECUTE FUNCTION public.log_foster_activity();
CREATE TRIGGER z_log_foster_activity AFTER INSERT OR UPDATE ON public.cat_behaviour_entries FOR EACH ROW EXECUTE FUNCTION public.log_foster_activity();