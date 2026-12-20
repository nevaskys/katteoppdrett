CREATE OR REPLACE FUNCTION public.complete_birth_log(_litter_id uuid, _birth_date date)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  log jsonb;
  entry jsonb;
  new_kittens jsonb := '[]'::jsonb;
  new_id uuid;
  born_count integer;
  position integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT birth_log INTO log FROM public.litters
    WHERE id = _litter_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = '42501';
  END IF;
  IF _birth_date IS NULL THEN
    RAISE EXCEPTION 'Birth date required';
  END IF;
  IF jsonb_typeof(log->'kittens') IS DISTINCT FROM 'array' OR jsonb_array_length(log->'kittens') = 0 THEN
    RAISE EXCEPTION 'No kittens registered';
  END IF;

  FOR entry IN SELECT e FROM jsonb_array_elements(log->'kittens') WITH ORDINALITY AS t(e, ordinal) ORDER BY ordinal LOOP
    position := position + 1;
    -- A kitten already transferred keeps its row; finishing twice never creates it again.
    IF nullif(entry->>'kittenId', '') IS NULL THEN
      -- Kittens are listed by created_at, so each one is stamped a little later than the one born before it.
      INSERT INTO public.kittens (litter_id, user_id, gender, birth_weight, complication_type, complication_notes, notes, created_at)
      VALUES (
        _litter_id,
        auth.uid(),
        CASE WHEN entry->>'gender' IN ('male', 'female') THEN entry->>'gender' END,
        CASE WHEN (entry->>'weight') ~ '^[0-9]{1,4}$' THEN (entry->>'weight')::integer END,
        CASE WHEN entry->>'complicationType' IN ('stillborn', 'complications') THEN entry->>'complicationType' END,
        nullif(btrim(entry->>'complicationNotes'), ''),
        nullif(btrim(entry->>'note'), ''),
        now() + position * interval '1 millisecond'
      )
      RETURNING id INTO new_id;
      entry := entry || jsonb_build_object('kittenId', new_id);
    END IF;
    new_kittens := new_kittens || jsonb_build_array(entry);
  END LOOP;

  born_count := jsonb_array_length(new_kittens);
  UPDATE public.litters
  SET birth_log = log
        || jsonb_build_object('kittens', new_kittens)
        || jsonb_build_object('endedAt', coalesce(nullif(log->>'endedAt', ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))),
      birth_date = _birth_date,
      kitten_count = born_count,
      status = 'active'
  WHERE id = _litter_id AND user_id = auth.uid();
END;
$function$;