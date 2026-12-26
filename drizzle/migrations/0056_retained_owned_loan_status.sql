DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.retained_cat_candidates(text,date,text,text)'::regprocedure) INTO definition;
 definition := replace(definition, 'c.loan_status=''own''', 'c.loan_status IN (''own'',''lent_out'')'); EXECUTE definition;
 SELECT pg_get_functiondef('public.validate_retained_kitten_choice()'::regprocedure) INTO definition;
 definition := replace(definition, 'id=NEW.retained_cat_id AND user_id=NEW.user_id AND loan_status=''own''', 'id=NEW.retained_cat_id AND user_id=NEW.user_id');
 definition := replace(definition, 'user_id=NEW.user_id AND loan_status=''own'' FOR UPDATE', 'user_id=NEW.user_id AND loan_status IN (''own'',''lent_out'') FOR UPDATE'); EXECUTE definition;
END $$;