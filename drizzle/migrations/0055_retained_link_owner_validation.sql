DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.validate_retained_kitten_choice()'::regprocedure) INTO definition;
 IF position('IF NEW.status IS DISTINCT FROM ''keeping''' IN definition)=0 THEN RAISE EXCEPTION 'Unexpected kitten validation definition'; END IF;
 definition := replace(definition, 'IF NEW.status IS DISTINCT FROM ''keeping''', 'IF NEW.retained_cat_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.cats WHERE id=NEW.retained_cat_id AND user_id=NEW.user_id AND loan_status=''own'') THEN RAISE EXCEPTION ''You can only link your own cats'' USING ERRCODE=''42501''; END IF;
 IF TG_OP=''UPDATE'' AND OLD.retained_cat_id IS NOT NULL AND NEW.retained_cat_id IS DISTINCT FROM OLD.retained_cat_id THEN RAISE EXCEPTION ''Existing kitten link must be preserved''; END IF;
 IF NEW.status IS DISTINCT FROM ''keeping''');
 EXECUTE definition;
END $$;