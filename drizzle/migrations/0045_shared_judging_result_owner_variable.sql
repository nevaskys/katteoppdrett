CREATE OR REPLACE FUNCTION public.save_shared_judging_result(
  _cat_id uuid, _date date, _id uuid DEFAULT NULL, _judge_id uuid DEFAULT NULL, _show_id uuid DEFAULT NULL,
  _result text DEFAULT NULL, _images text[] DEFAULT '{}'::text[], _ocr_text text DEFAULT NULL,
  _structured_result jsonb DEFAULT NULL, _my_rating integer DEFAULT NULL, _notes text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid := auth.uid(); v_owner uuid; cat_name text; saved public.judging_results%ROWTYPE;
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'Autentisering påkrevd' USING ERRCODE = '42501'; END IF;
  SELECT c.user_id, c.name INTO v_owner, cat_name FROM public.cats c WHERE c.id = _cat_id;
  IF v_owner IS NULL OR v_owner = actor THEN RAISE EXCEPTION 'Katten er ikke delt med deg' USING ERRCODE = '42501'; END IF;
  PERFORM 1 FROM public.foster_shares s WHERE s.cat_id = _cat_id AND s.foster_user_id = actor AND s.owner_id = v_owner FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Katten er ikke delt med deg' USING ERRCODE = '42501'; END IF;
  IF _date IS NULL OR (_my_rating IS NOT NULL AND (_my_rating < 0 OR _my_rating > 5)) THEN RAISE EXCEPTION 'Kontroller dato og vurdering' USING ERRCODE = '22023'; END IF;
  IF _id IS NOT NULL THEN
    SELECT * INTO saved FROM public.judging_results r WHERE r.id = _id AND r.cat_id = _cat_id AND r.user_id = v_owner FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Resultatet tilhører ikke den delte katten' USING ERRCODE = '42501'; END IF;
  END IF;
  IF _judge_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.judges j WHERE j.id = _judge_id AND j.user_id IN (v_owner, actor)) THEN RAISE EXCEPTION 'Dommeren er ikke tilgjengelig' USING ERRCODE = '42501'; END IF;
  IF _show_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.shows s WHERE s.id = _show_id AND s.user_id IN (v_owner, actor)) THEN RAISE EXCEPTION 'Utstillingen er ikke tilgjengelig' USING ERRCODE = '42501'; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.judging_results (cat_id, user_id, judge_id, show_id, date, result, images, ocr_text, structured_result, my_rating, notes)
    VALUES (_cat_id, v_owner, _judge_id, _show_id, _date, _result, coalesce(_images, '{}'::text[]), _ocr_text, _structured_result, _my_rating, _notes) RETURNING * INTO saved;
  ELSE
    UPDATE public.judging_results SET judge_id = _judge_id, show_id = _show_id, date = _date, result = _result, images = coalesce(_images, '{}'::text[]), ocr_text = _ocr_text, structured_result = _structured_result, my_rating = _my_rating, notes = _notes
    WHERE id = _id AND cat_id = _cat_id AND user_id = v_owner RETURNING * INTO saved;
  END IF;
  INSERT INTO public.foster_activity (owner_id, actor_id, what, action, target_id, cat_id, title)
  VALUES (v_owner, actor, 'judging_result', CASE WHEN _id IS NULL THEN 'added' ELSE 'edited' END, saved.id, _cat_id, cat_name)
  ON CONFLICT (owner_id, actor_id, what, target_id) DO UPDATE SET created_at = now(), title = excluded.title, action = excluded.action;
  RETURN to_jsonb(saved);
END $$;