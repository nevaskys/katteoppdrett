ALTER TABLE public.mating_attempts ADD COLUMN reproduction jsonb;
CREATE FUNCTION public.validate_mating_reproduction() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.reproduction IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.reproduction) <> 'object' OR coalesce(NEW.reproduction->>'outcome','pending') NOT IN ('pending','not_pregnant','miscarriage_all','birth','unknown') THEN RAISE EXCEPTION 'Invalid reproductive outcome'; END IF;
 IF NEW.reproduction ? 'deadFetuses' AND NEW.reproduction->'deadFetuses' <> 'null'::jsonb AND (NEW.reproduction->>'deadFetuses' !~ '^\d+$' OR (NEW.reproduction->>'deadFetuses')::numeric > 100) THEN RAISE EXCEPTION 'Invalid fetus count'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_mating_reproduction BEFORE INSERT OR UPDATE OF reproduction ON public.mating_attempts FOR EACH ROW EXECUTE FUNCTION public.validate_mating_reproduction();