-- 1. Shares and foster-only accounts
CREATE TABLE public.foster_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  cat_id uuid NOT NULL REFERENCES public.cats(id) ON DELETE CASCADE,
  foster_user_id uuid NOT NULL,
  foster_name text NOT NULL,
  foster_email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cat_id, foster_user_id)
);
CREATE INDEX foster_shares_foster_idx ON public.foster_shares (foster_user_id, cat_id);
CREATE INDEX foster_shares_owner_idx ON public.foster_shares (owner_id);
GRANT SELECT ON public.foster_shares TO authenticated;
GRANT ALL ON public.foster_shares TO service_role;
ALTER TABLE public.foster_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their shares" ON public.foster_shares FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()));

CREATE TABLE public.foster_accounts (
  user_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.foster_accounts TO authenticated;
GRANT ALL ON public.foster_accounts TO service_role;
ALTER TABLE public.foster_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own foster marker" ON public.foster_accounts FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

-- 2. Buyer information moves to owner-only tables
CREATE TABLE public.kitten_private (
  kitten_id uuid PRIMARY KEY REFERENCES public.kittens(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  user_id uuid NOT NULL,
  reserved_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX kitten_private_user_idx ON public.kitten_private (user_id);
GRANT SELECT ON public.kitten_private TO authenticated;
GRANT ALL ON public.kitten_private TO service_role;
ALTER TABLE public.kitten_private ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read kitten buyers" ON public.kitten_private FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TABLE public.litter_private (
  litter_id uuid PRIMARY KEY REFERENCES public.litters(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  user_id uuid NOT NULL,
  buyers_info text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX litter_private_user_idx ON public.litter_private (user_id);
GRANT SELECT ON public.litter_private TO authenticated;
GRANT ALL ON public.litter_private TO service_role;
ALTER TABLE public.litter_private ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read litter buyers" ON public.litter_private FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

INSERT INTO public.kitten_private (kitten_id, user_id, reserved_by)
  SELECT id, user_id, btrim(reserved_by) FROM public.kittens WHERE reserved_by IS NOT NULL AND btrim(reserved_by) <> '';
INSERT INTO public.litter_private (litter_id, user_id, buyers_info)
  SELECT id, user_id, buyers_info FROM public.litters WHERE buyers_info IS NOT NULL AND btrim(buyers_info) <> '';
UPDATE public.kittens SET reserved_by = NULL WHERE reserved_by IS NOT NULL;
UPDATE public.litters SET buyers_info = NULL WHERE buyers_info IS NOT NULL;
COMMENT ON COLUMN public.kittens.reserved_by IS 'DEPRECATED for reading: written values are moved to kitten_private by trigger and the column stays NULL';
COMMENT ON COLUMN public.litters.buyers_info IS 'DEPRECATED for reading: written values are moved to litter_private by trigger and the column stays NULL';

-- A written buyer never stays on the shared row. NULL means "not sent"; an empty string clears it.
CREATE FUNCTION public.move_kitten_buyer() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.reserved_by IS NOT NULL THEN
    IF auth.uid() IS NULL OR auth.uid() = NEW.user_id THEN
      INSERT INTO public.kitten_private (kitten_id, user_id, reserved_by)
      VALUES (NEW.id, NEW.user_id, nullif(btrim(NEW.reserved_by), ''))
      ON CONFLICT (kitten_id) DO UPDATE SET reserved_by = excluded.reserved_by, updated_at = now();
    END IF;
    NEW.reserved_by := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE FUNCTION public.move_litter_buyers() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.buyers_info IS NOT NULL THEN
    IF auth.uid() IS NULL OR auth.uid() = NEW.user_id THEN
      INSERT INTO public.litter_private (litter_id, user_id, buyers_info)
      VALUES (NEW.id, NEW.user_id, nullif(btrim(NEW.buyers_info), ''))
      ON CONFLICT (litter_id) DO UPDATE SET buyers_info = excluded.buyers_info, updated_at = now();
    END IF;
    NEW.buyers_info := NULL;
  END IF;
  RETURN NEW;
END $$;

-- 3. Who entered what
ALTER TABLE public.kitten_notes ADD COLUMN created_by uuid DEFAULT auth.uid();
ALTER TABLE public.cat_weight_entries ADD COLUMN created_by uuid DEFAULT auth.uid();
ALTER TABLE public.cat_behaviour_entries ADD COLUMN created_by uuid DEFAULT auth.uid();
ALTER TABLE public.kittens ADD COLUMN updated_by uuid;
ALTER TABLE public.litters ADD COLUMN updated_by uuid;

CREATE FUNCTION public.stamp_editor() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN NEW.updated_by := auth.uid(); END IF;
  RETURN NEW;
END $$;

-- 4. Helpers for the access rules
CREATE FUNCTION public.shared_cat_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT cat_id FROM public.foster_shares WHERE foster_user_id = auth.uid()
$$;
CREATE FUNCTION public.shared_litter_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT l.id FROM public.litters l JOIN public.foster_shares s ON s.cat_id = l.mother_id WHERE s.foster_user_id = auth.uid()
$$;
CREATE FUNCTION public.shared_kitten_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT k.id FROM public.kittens k JOIN public.litters l ON l.id = k.litter_id
  JOIN public.foster_shares s ON s.cat_id = l.mother_id WHERE s.foster_user_id = auth.uid()
$$;
CREATE FUNCTION public.can_edit_litter(_litter_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.litters l WHERE l.id = _litter_id AND (
      l.user_id = auth.uid()
      OR l.mother_id IN (SELECT cat_id FROM public.foster_shares WHERE foster_user_id = auth.uid())
    )
  )
$$;
-- Names for "entered by": the people I share with, and the breeders who share with me.
CREATE FUNCTION public.sharing_people() RETURNS TABLE (user_id uuid, name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.foster_user_id, s.foster_name FROM public.foster_shares s WHERE s.owner_id = auth.uid()
  UNION
  SELECT s.owner_id, coalesce(nullif(btrim(p.cattery_name), ''), 'Oppdretter')
  FROM public.foster_shares s LEFT JOIN public.profiles p ON p.user_id = s.owner_id
  WHERE s.foster_user_id = auth.uid()
$$;
CREATE FUNCTION public.user_id_by_email(_email text) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM auth.users WHERE lower(email) = lower(btrim(_email)) LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.shared_cat_ids(), public.shared_litter_ids(), public.shared_kitten_ids(), public.can_edit_litter(uuid), public.sharing_people(), public.user_id_by_email(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.user_id_by_email(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.shared_cat_ids(), public.shared_litter_ids(), public.shared_kitten_ids(), public.can_edit_litter(uuid), public.sharing_people() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.user_id_by_email(text) TO service_role;

-- 5. What a foster home adds belongs to the breeder; the owner of a row never changes.
CREATE FUNCTION public.set_shared_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.user_id := OLD.user_id;
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'litters' THEN SELECT c.user_id INTO owner FROM public.cats c WHERE c.id = NEW.mother_id;
  ELSIF TG_TABLE_NAME = 'kittens' THEN SELECT l.user_id INTO owner FROM public.litters l WHERE l.id = NEW.litter_id;
  ELSIF TG_TABLE_NAME = 'kitten_notes' THEN SELECT k.user_id INTO owner FROM public.kittens k WHERE k.id = NEW.kitten_id;
  ELSE SELECT c.user_id INTO owner FROM public.cats c WHERE c.id = NEW.cat_id;
  END IF;
  -- The access rules then decide whether the caller may add to that breeder's cat or litter.
  IF owner IS NOT NULL AND auth.uid() IS NOT NULL AND NEW.user_id = auth.uid() AND owner <> auth.uid() THEN
    NEW.user_id := owner;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER a_set_shared_owner BEFORE INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.set_shared_owner();
CREATE TRIGGER a_set_shared_owner BEFORE INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.set_shared_owner();
CREATE TRIGGER a_set_shared_owner BEFORE INSERT OR UPDATE ON public.kitten_notes FOR EACH ROW EXECUTE FUNCTION public.set_shared_owner();
CREATE TRIGGER a_set_shared_owner BEFORE INSERT OR UPDATE ON public.cat_weight_entries FOR EACH ROW EXECUTE FUNCTION public.set_shared_owner();
CREATE TRIGGER a_set_shared_owner BEFORE INSERT OR UPDATE ON public.cat_behaviour_entries FOR EACH ROW EXECUTE FUNCTION public.set_shared_owner();
CREATE TRIGGER b_move_buyer BEFORE INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.move_kitten_buyer();
CREATE TRIGGER b_move_buyers BEFORE INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.move_litter_buyers();
CREATE TRIGGER c_stamp_editor BEFORE INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.stamp_editor();
CREATE TRIGGER c_stamp_editor BEFORE INSERT OR UPDATE ON public.litters FOR EACH ROW EXECUTE FUNCTION public.stamp_editor();

-- 6. Access for the foster home: read, add and edit, never delete
CREATE POLICY "Foster reads shared cat" ON public.cats FOR SELECT TO authenticated
  USING (id IN (SELECT public.shared_cat_ids()));

CREATE POLICY "Foster reads shared litters" ON public.litters FOR SELECT TO authenticated
  USING (mother_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster adds shared litters" ON public.litters FOR INSERT TO authenticated
  WITH CHECK (mother_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster edits shared litters" ON public.litters FOR UPDATE TO authenticated
  USING (mother_id IN (SELECT public.shared_cat_ids())) WITH CHECK (mother_id IN (SELECT public.shared_cat_ids()));

CREATE POLICY "Foster reads shared kittens" ON public.kittens FOR SELECT TO authenticated
  USING (litter_id IN (SELECT public.shared_litter_ids()));
CREATE POLICY "Foster adds shared kittens" ON public.kittens FOR INSERT TO authenticated
  WITH CHECK (litter_id IN (SELECT public.shared_litter_ids()));
CREATE POLICY "Foster edits shared kittens" ON public.kittens FOR UPDATE TO authenticated
  USING (litter_id IN (SELECT public.shared_litter_ids())) WITH CHECK (litter_id IN (SELECT public.shared_litter_ids()));

CREATE POLICY "Foster reads shared kitten notes" ON public.kitten_notes FOR SELECT TO authenticated
  USING (kitten_id IN (SELECT public.shared_kitten_ids()));
CREATE POLICY "Foster adds shared kitten notes" ON public.kitten_notes FOR INSERT TO authenticated
  WITH CHECK (kitten_id IN (SELECT public.shared_kitten_ids()));
CREATE POLICY "Foster edits shared kitten notes" ON public.kitten_notes FOR UPDATE TO authenticated
  USING (kitten_id IN (SELECT public.shared_kitten_ids())) WITH CHECK (kitten_id IN (SELECT public.shared_kitten_ids()));

CREATE POLICY "Foster reads shared cat weights" ON public.cat_weight_entries FOR SELECT TO authenticated
  USING (cat_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster adds shared cat weights" ON public.cat_weight_entries FOR INSERT TO authenticated
  WITH CHECK (cat_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster edits shared cat weights" ON public.cat_weight_entries FOR UPDATE TO authenticated
  USING (cat_id IN (SELECT public.shared_cat_ids())) WITH CHECK (cat_id IN (SELECT public.shared_cat_ids()));

CREATE POLICY "Foster reads shared behaviour" ON public.cat_behaviour_entries FOR SELECT TO authenticated
  USING (cat_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster adds shared behaviour" ON public.cat_behaviour_entries FOR INSERT TO authenticated
  WITH CHECK (cat_id IN (SELECT public.shared_cat_ids()));
CREATE POLICY "Foster edits shared behaviour" ON public.cat_behaviour_entries FOR UPDATE TO authenticated
  USING (cat_id IN (SELECT public.shared_cat_ids())) WITH CHECK (cat_id IN (SELECT public.shared_cat_ids()));

-- A foster-only account has no cats or litters of its own.
CREATE POLICY "Foster accounts add no cats" ON public.cats AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) NOT IN (SELECT user_id FROM public.foster_accounts));
CREATE POLICY "Foster accounts add only shared litters" ON public.litters AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) NOT IN (SELECT user_id FROM public.foster_accounts) OR mother_id IN (SELECT public.shared_cat_ids()));

-- 7. The litter functions also work for the foster home of the litter's mother
CREATE OR REPLACE FUNCTION public.prepare_litter_kittens(_litter_id uuid)
 RETURNS void LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  owned_litter public.litters%ROWTYPE;
  existing_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO owned_litter FROM public.litters
    WHERE id = _litter_id AND public.can_edit_litter(id) FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = '42501';
  END IF;
  IF owned_litter.birth_date IS NULL OR coalesce(owned_litter.kitten_count, 0) <= 0 THEN
    RETURN;
  END IF;
  SELECT count(*) INTO existing_count FROM public.kittens WHERE litter_id = _litter_id;
  IF owned_litter.kitten_count > existing_count THEN
    INSERT INTO public.kittens (litter_id, user_id)
      SELECT _litter_id, owned_litter.user_id
      FROM generate_series(1, owned_litter.kitten_count - existing_count);
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_birth_log(_litter_id uuid, _birth_date date)
 RETURNS void LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  log jsonb;
  litter_owner uuid;
  entry jsonb;
  new_kittens jsonb := '[]'::jsonb;
  new_id uuid;
  born_count integer;
  position integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT birth_log, user_id INTO log, litter_owner FROM public.litters
    WHERE id = _litter_id AND public.can_edit_litter(id) FOR UPDATE;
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
        litter_owner,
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
  WHERE id = _litter_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.edit_mother_weight_entry(_cat_id uuid, _litter_id uuid, _entry_id text, _date date, _weight_kg numeric, _notes text, _delete boolean DEFAULT false)
 RETURNS void LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE old_entries jsonb; new_entries jsonb; litter_owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT coalesce(mother_weight_log, '[]'::jsonb), user_id INTO old_entries, litter_owner FROM public.litters
  WHERE id = _litter_id AND mother_id = _cat_id AND public.can_edit_litter(id) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Litter not found'; END IF;
  -- Only the breeder removes a weighing.
  IF _delete AND litter_owner <> auth.uid() THEN RAISE EXCEPTION 'Only the owner can delete' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(old_entries) e WHERE e->>'id' = _entry_id) THEN RAISE EXCEPTION 'Entry not found'; END IF;
  IF NOT _delete AND (_date IS NULL OR _weight_kg IS NULL OR _weight_kg <= 0 OR _weight_kg >= 10000) THEN RAISE EXCEPTION 'Invalid weight or date'; END IF;
  SELECT coalesce(jsonb_agg(CASE WHEN e->>'id' = _entry_id THEN e || jsonb_build_object('date', _date, 'weight', _weight_kg * 1000, 'notes', nullif(btrim(_notes), '')) ELSE e END ORDER BY ordinal), '[]'::jsonb)
  INTO new_entries FROM jsonb_array_elements(old_entries) WITH ORDINALITY AS t(e, ordinal)
  WHERE NOT (_delete AND e->>'id' = _entry_id);
  UPDATE public.litters SET mother_weight_log = new_entries WHERE id = _litter_id;
END;
$function$;