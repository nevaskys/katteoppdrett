ALTER TABLE public.litters ADD COLUMN weight_rules jsonb;
ALTER TABLE public.kittens ADD COLUMN weight_rules jsonb;
CREATE FUNCTION public.validate_weight_rules() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE band text; r jsonb; BEGIN
 IF TG_OP='UPDATE' AND NEW.weight_rules IS NOT DISTINCT FROM OLD.weight_rules THEN RETURN NEW; END IF;
 IF NEW.weight_rules IS NOT NULL OR TG_OP='UPDATE' THEN
  IF auth.uid() IS NULL OR NEW.user_id <> auth.uid() THEN RAISE EXCEPTION 'Only the owner can change weight rules'; END IF;
 END IF;
 IF NEW.weight_rules IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.weight_rules)<>'object' THEN RAISE EXCEPTION 'Invalid weight rules'; END IF;
 FOREACH band IN ARRAY ARRAY['newborn','young','older'] LOOP
  r:=NEW.weight_rules->band;
  IF r IS NULL OR jsonb_typeof(r)<>'object' OR jsonb_typeof(r->'grams') IS DISTINCT FROM 'number' OR jsonb_typeof(r->'percent') IS DISTINCT FROM 'number' OR jsonb_typeof(r->'useGrams') IS DISTINCT FROM 'boolean' OR jsonb_typeof(r->'usePercent') IS DISTINCT FROM 'boolean' OR coalesce(r->>'operator','') NOT IN ('and','or') THEN RAISE EXCEPTION 'Invalid age-based weight rule'; END IF;
  IF (r->>'grams')::numeric<0 OR (r->>'grams')::numeric>2000 OR (r->>'percent')::numeric<0 OR (r->>'percent')::numeric>100 OR ((r->>'useGrams')::boolean AND (r->>'grams')::numeric<=0) OR ((r->>'usePercent')::boolean AND (r->>'percent')::numeric<=0) THEN RAISE EXCEPTION 'Invalid weight limit'; END IF;
 END LOOP;
 RETURN NEW; END $$;
CREATE TRIGGER validate_litter_weight_rules BEFORE INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.validate_weight_rules();
CREATE TRIGGER validate_kitten_weight_rules BEFORE INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.validate_weight_rules();
CREATE OR REPLACE FUNCTION public.read_litter_weight_contexts(_litter_ids uuid[]) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(jsonb_object_agg(l.id::text,jsonb_build_object('settings','{}'::jsonb,'litterRules',l.weight_rules,'kittenRules',coalesce((SELECT jsonb_object_agg(k.id::text,k.weight_rules) FROM public.kittens k WHERE k.litter_id=l.id AND k.weight_rules IS NOT NULL),'{}'::jsonb),'birthTimes',coalesce((SELECT jsonb_object_agg(e->>'kittenId',e->>'bornAt') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(l.birth_log->'kittens')='array' THEN l.birth_log->'kittens' ELSE '[]'::jsonb END) e WHERE nullif(e->>'kittenId','') IS NOT NULL AND nullif(e->>'bornAt','') IS NOT NULL),'{}'::jsonb))),'{}'::jsonb)
 FROM public.litters l WHERE l.id=ANY(_litter_ids) AND (l.user_id=(select auth.uid()) OR l.id IN (SELECT public.shared_litter_ids())); $$;
CREATE TABLE public.weight_alert_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, kitten_id uuid NOT NULL REFERENCES public.kittens(id) ON DELETE CASCADE,
 signature text NOT NULL, alerts jsonb NOT NULL, first_seen_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz,
 UNIQUE(user_id,kitten_id,signature)
);
CREATE INDEX weight_alert_history_kitten_idx ON public.weight_alert_history(kitten_id);
CREATE INDEX weight_alert_history_owner_idx ON public.weight_alert_history(user_id,first_seen_at DESC);
GRANT SELECT ON public.weight_alert_history TO authenticated;
GRANT ALL ON public.weight_alert_history TO service_role;
ALTER TABLE public.weight_alert_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads weight alert history" ON public.weight_alert_history FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.record_weight_alert_state(_kitten_id uuid,_signature text,_alerts jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid; BEGIN
 SELECT user_id INTO owner_id FROM public.kittens WHERE id=_kitten_id;
 IF auth.uid() IS NULL OR owner_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Only the owner can record weight alert history'; END IF;
 IF jsonb_typeof(_alerts) IS DISTINCT FROM 'array' OR jsonb_array_length(_alerts)>20 OR length(coalesce(_signature,''))>24000 OR pg_column_size(_alerts)>32000 THEN RAISE EXCEPTION 'Invalid alert state'; END IF;
 UPDATE public.weight_alert_history SET resolved_at=now() WHERE user_id=auth.uid() AND kitten_id=_kitten_id AND resolved_at IS NULL AND (jsonb_array_length(_alerts)=0 OR signature IS DISTINCT FROM _signature);
 IF jsonb_array_length(_alerts)>0 THEN
 INSERT INTO public.weight_alert_history(user_id,kitten_id,signature,alerts) VALUES(auth.uid(),_kitten_id,_signature,_alerts)
 ON CONFLICT(user_id,kitten_id,signature) DO UPDATE SET resolved_at=NULL;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.record_weight_alert_state(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_weight_alert_state(uuid,text,jsonb) TO authenticated;