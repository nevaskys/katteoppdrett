CREATE OR REPLACE FUNCTION public.edit_mother_weight_entry(_cat_id uuid, _litter_id uuid, _entry_id text, _date date, _weight_kg numeric, _notes text, _delete boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE old_entries jsonb; new_entries jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT coalesce(mother_weight_log, '[]'::jsonb) INTO old_entries FROM public.litters
  WHERE id = _litter_id AND mother_id = _cat_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Litter not found'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(old_entries) e WHERE e->>'id' = _entry_id) THEN RAISE EXCEPTION 'Entry not found'; END IF;
  IF NOT _delete AND (_date IS NULL OR _weight_kg IS NULL OR _weight_kg <= 0 OR _weight_kg >= 10000) THEN RAISE EXCEPTION 'Invalid weight or date'; END IF;
  SELECT coalesce(jsonb_agg(CASE WHEN e->>'id' = _entry_id THEN e || jsonb_build_object('date', _date, 'weight', _weight_kg * 1000, 'notes', nullif(btrim(_notes), '')) ELSE e END ORDER BY ordinal), '[]'::jsonb)
  INTO new_entries FROM jsonb_array_elements(old_entries) WITH ORDINALITY AS t(e, ordinal)
  WHERE NOT (_delete AND e->>'id' = _entry_id);
  UPDATE public.litters SET mother_weight_log = new_entries WHERE id = _litter_id AND user_id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.edit_mother_weight_entry(uuid, uuid, text, date, numeric, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_mother_weight_entry(uuid, uuid, text, date, numeric, text, boolean) TO authenticated;
