CREATE OR REPLACE FUNCTION public.prepare_litter_kittens(_litter_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  owned_litter public.litters%ROWTYPE;
  existing_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO owned_litter FROM public.litters
    WHERE id = _litter_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = '42501';
  END IF;
  IF owned_litter.birth_date IS NULL OR coalesce(owned_litter.kitten_count, 0) <= 0 THEN
    RETURN;
  END IF;
  SELECT count(*) INTO existing_count FROM public.kittens WHERE litter_id = _litter_id;
  IF owned_litter.kitten_count > existing_count THEN
    INSERT INTO public.kittens (litter_id, user_id)
      SELECT _litter_id, auth.uid()
      FROM generate_series(1, owned_litter.kitten_count - existing_count);
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.prepare_litter_kittens(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prepare_litter_kittens(uuid) TO authenticated;
COMMENT ON FUNCTION public.prepare_litter_kittens(uuid) IS 'Owner-only, serialized creation of missing kittens from a born litter count. Never deletes or overwrites existing kittens.';