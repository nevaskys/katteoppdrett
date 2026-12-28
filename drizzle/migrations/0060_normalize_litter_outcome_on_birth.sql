CREATE OR REPLACE FUNCTION public.validate_litter_reproduction()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
 IF NEW.reproduction IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.reproduction) <> 'object' OR coalesce(NEW.reproduction->>'outcome','pending') NOT IN ('pending','not_pregnant','miscarriage_all','birth','unknown') THEN RAISE EXCEPTION 'Invalid reproductive outcome'; END IF;
 IF NEW.reproduction ? 'deadFetuses' AND NEW.reproduction->'deadFetuses' <> 'null'::jsonb AND (NEW.reproduction->>'deadFetuses' !~ '^\d+$' OR (NEW.reproduction->>'deadFetuses')::numeric > 100) THEN RAISE EXCEPTION 'Invalid fetus count'; END IF;
 IF coalesce(NEW.reproduction->>'outcome','pending') IN ('not_pregnant','miscarriage_all') AND (NEW.birth_date IS NOT NULL OR coalesce(NEW.kitten_count,0)>0 OR EXISTS (SELECT 1 FROM public.kittens WHERE litter_id=NEW.id)) THEN RAISE EXCEPTION 'Existing birth information must be preserved; this outcome is incompatible with a born litter'; END IF;
 IF NEW.birth_date IS NOT NULL AND coalesce(NEW.reproduction->>'outcome','pending') = 'pending' THEN
  NEW.reproduction := jsonb_set(NEW.reproduction, '{outcome}', '"birth"'::jsonb);
 END IF;
 RETURN NEW;
END $function$;