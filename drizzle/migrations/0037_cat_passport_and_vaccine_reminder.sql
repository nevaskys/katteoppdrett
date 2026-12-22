ALTER TABLE public.cat_health_records
  ADD COLUMN chip_number text,
  ADD COLUMN passport_number text,
  ADD COLUMN remind_date date;

ALTER TABLE public.cat_health_records DROP CONSTRAINT cat_health_records_kind_check;
ALTER TABLE public.cat_health_records ADD CONSTRAINT cat_health_records_kind_check
  CHECK (kind = ANY (ARRAY['dna'::text, 'hd'::text, 'vaccination'::text, 'passport'::text, 'other'::text]));

ALTER TABLE public.tasks
  ADD COLUMN health_record_id uuid UNIQUE REFERENCES public.cat_health_records(id) ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.sync_vaccine_reminder()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  cat_name text;
BEGIN
  IF NEW.kind <> 'vaccination' OR NEW.remind_date IS NULL THEN
    DELETE FROM public.tasks WHERE health_record_id = NEW.id AND status IS DISTINCT FROM 'completed';
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.remind_date IS NOT DISTINCT FROM OLD.remind_date
     AND NEW.title IS NOT DISTINCT FROM OLD.title AND NEW.kind = OLD.kind THEN
    RETURN NEW;
  END IF;
  SELECT name INTO cat_name FROM public.cats WHERE id = NEW.cat_id;
  INSERT INTO public.tasks (user_id, title, due_date, status, related_cat_id, health_record_id)
  VALUES (NEW.user_id, 'Ny vaksine: ' || NEW.title || coalesce(' – ' || cat_name, ''), NEW.remind_date, 'pending', NEW.cat_id, NEW.id)
  ON CONFLICT (health_record_id) DO UPDATE
    SET title = EXCLUDED.title,
        due_date = EXCLUDED.due_date,
        status = CASE WHEN public.tasks.due_date IS DISTINCT FROM EXCLUDED.due_date THEN 'pending' ELSE public.tasks.status END;
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_vaccine_reminder
AFTER INSERT OR UPDATE ON public.cat_health_records
FOR EACH ROW EXECUTE FUNCTION public.sync_vaccine_reminder();