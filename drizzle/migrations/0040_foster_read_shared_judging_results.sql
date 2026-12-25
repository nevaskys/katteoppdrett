CREATE OR REPLACE FUNCTION public.read_shared_judging_results(_cat_id uuid DEFAULT NULL, _result_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object(
    'cats', jsonb_build_object('id', c.id, 'name', c.name),
    'judges', CASE WHEN j.id IS NULL THEN NULL ELSE jsonb_build_object('id', j.id, 'name', j.name) END,
    'shows', CASE WHEN s.id IS NULL THEN NULL ELSE jsonb_build_object('id', s.id, 'name', s.name, 'location', s.location) END
  ) ORDER BY r.date DESC, r.id DESC), '[]'::jsonb)
  FROM public.judging_results r
  JOIN public.cats c ON c.id = r.cat_id
  LEFT JOIN public.judges j ON j.id = r.judge_id
  LEFT JOIN public.shows s ON s.id = r.show_id
  WHERE auth.uid() IS NOT NULL
    AND r.cat_id IN (SELECT public.shared_cat_ids())
    AND (_cat_id IS NOT NULL OR _result_id IS NOT NULL)
    AND (_cat_id IS NULL OR r.cat_id = _cat_id)
    AND (_result_id IS NULL OR r.id = _result_id);
$$;
REVOKE ALL ON FUNCTION public.read_shared_judging_results(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.read_shared_judging_results(uuid, uuid) TO authenticated;
COMMENT ON FUNCTION public.read_shared_judging_results(uuid, uuid) IS 'Read only the currently shared cat results; excludes unrelated judge/show notes. No write privileges.';