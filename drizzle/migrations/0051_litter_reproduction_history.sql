ALTER TABLE public.litters ADD COLUMN reproduction jsonb;
CREATE OR REPLACE FUNCTION public.validate_litter_reproduction() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NEW.reproduction IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.reproduction) <> 'object' OR coalesce(NEW.reproduction->>'outcome','pending') NOT IN ('pending','not_pregnant','miscarriage_all','birth','unknown') THEN RAISE EXCEPTION 'Invalid reproductive outcome'; END IF;
 IF NEW.reproduction ? 'deadFetuses' AND NEW.reproduction->'deadFetuses' <> 'null'::jsonb AND (NEW.reproduction->>'deadFetuses' !~ '^\d+$' OR (NEW.reproduction->>'deadFetuses')::numeric > 100) THEN RAISE EXCEPTION 'Invalid fetus count'; END IF;
 IF coalesce(NEW.reproduction->>'outcome','pending') IN ('not_pregnant','miscarriage_all') AND (NEW.birth_date IS NOT NULL OR coalesce(NEW.kitten_count,0)>0 OR EXISTS (SELECT 1 FROM public.kittens WHERE litter_id=NEW.id)) THEN RAISE EXCEPTION 'Existing birth information must be preserved; this outcome is incompatible with a born litter'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_litter_reproduction() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_litter_reproduction BEFORE INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.validate_litter_reproduction();
DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.sync_litter_insurance_tasks()'::regprocedure) INTO definition;
 IF position('IF NEW.birth_date IS NULL THEN RETURN NEW; END IF;' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected insurance reminder definition'; END IF;
 definition := replace(definition,'IF NEW.birth_date IS NULL THEN RETURN NEW; END IF;', 'IF NEW.birth_date IS NULL OR coalesce(NEW.reproduction->>''historical'',''false'') = ''true'' OR coalesce(NEW.reproduction->>''outcome'','''') IN (''not_pregnant'',''miscarriage_all'',''unknown'') THEN RETURN NEW; END IF;');
 EXECUTE definition;
END $$;