CREATE OR REPLACE FUNCTION public.validate_weight_rules() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE band text; r jsonb; BEGIN
 IF TG_OP='UPDATE' AND NEW.weight_rules IS NOT DISTINCT FROM OLD.weight_rules THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN IF auth.uid() IS NULL OR OLD.user_id<>auth.uid() OR NEW.user_id<>auth.uid() THEN RAISE EXCEPTION 'Only the owner can change weight rules'; END IF;
 ELSIF NEW.weight_rules IS NOT NULL AND (auth.uid() IS NULL OR NEW.user_id<>auth.uid()) THEN RAISE EXCEPTION 'Only the owner can change weight rules'; END IF;
 IF NEW.weight_rules IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.weight_rules)<>'object' THEN RAISE EXCEPTION 'Invalid weight rules'; END IF;
 FOREACH band IN ARRAY ARRAY['newborn','young','older'] LOOP
 r:=NEW.weight_rules->band;
 IF r IS NULL OR jsonb_typeof(r)<>'object' OR jsonb_typeof(r->'grams') IS DISTINCT FROM 'number' OR jsonb_typeof(r->'percent') IS DISTINCT FROM 'number' OR jsonb_typeof(r->'useGrams') IS DISTINCT FROM 'boolean' OR jsonb_typeof(r->'usePercent') IS DISTINCT FROM 'boolean' OR coalesce(r->>'operator','') NOT IN ('and','or') THEN RAISE EXCEPTION 'Invalid age-based weight rule'; END IF;
 IF (r->>'grams')::numeric<0 OR (r->>'grams')::numeric>2000 OR (r->>'percent')::numeric<0 OR (r->>'percent')::numeric>100 OR ((r->>'useGrams')::boolean AND (r->>'grams')::numeric<=0) OR ((r->>'usePercent')::boolean AND (r->>'percent')::numeric<=0) THEN RAISE EXCEPTION 'Invalid weight limit'; END IF;
 END LOOP;RETURN NEW;END $$;
CREATE OR REPLACE FUNCTION public.read_litter_weight_contexts(_litter_ids uuid[]) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(jsonb_object_agg(l.id::text,jsonb_build_object('settings',jsonb_strip_nulls(jsonb_build_object('criticalLossPercent',p.weight_settings->'criticalLossPercent','siblingLowerPercent',p.weight_settings->'siblingLowerPercent','reminderHours',p.weight_settings->'reminderHours','reminders',p.weight_settings->'reminders')),'litterRules',l.weight_rules,'kittenRules',coalesce((SELECT jsonb_object_agg(k.id::text,k.weight_rules) FROM public.kittens k WHERE k.litter_id=l.id AND k.weight_rules IS NOT NULL),'{}'::jsonb),'birthTimes',coalesce((SELECT jsonb_object_agg(e->>'kittenId',e->>'bornAt') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(l.birth_log->'kittens')='array' THEN l.birth_log->'kittens' ELSE '[]'::jsonb END) e WHERE nullif(e->>'kittenId','') IS NOT NULL AND nullif(e->>'bornAt','') IS NOT NULL),'{}'::jsonb))),'{}'::jsonb)
 FROM public.litters l LEFT JOIN public.profiles p ON p.user_id=l.user_id WHERE l.id=ANY(_litter_ids) AND (l.user_id=(select auth.uid()) OR l.id IN (SELECT public.shared_litter_ids())); $$;
CREATE OR REPLACE FUNCTION public.record_weight_alert_state(_kitten_id uuid,_signature text,_alerts jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE owner_id uuid; key text; BEGIN
 SELECT user_id INTO owner_id FROM public.kittens WHERE id=_kitten_id;
 IF auth.uid() IS NULL OR owner_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Only the owner can record weight alert history'; END IF;
 IF jsonb_typeof(_alerts) IS DISTINCT FROM 'array' OR jsonb_array_length(_alerts)>20 OR length(coalesce(_signature,''))>24000 OR pg_column_size(_alerts)>32000 THEN RAISE EXCEPTION 'Invalid alert state'; END IF;
 key:=md5(coalesce(_signature,''));
 UPDATE public.weight_alert_history SET resolved_at=now() WHERE user_id=auth.uid() AND kitten_id=_kitten_id AND resolved_at IS NULL AND (jsonb_array_length(_alerts)=0 OR signature IS DISTINCT FROM key);
 IF jsonb_array_length(_alerts)>0 THEN INSERT INTO public.weight_alert_history(user_id,kitten_id,signature,alerts) VALUES(auth.uid(),_kitten_id,key,_alerts) ON CONFLICT(user_id,kitten_id,signature) DO UPDATE SET resolved_at=NULL; END IF;
 END $$;