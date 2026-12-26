ALTER TABLE public.kittens ADD COLUMN retained_cat_id uuid REFERENCES public.cats(id), ADD COLUMN retention_choice jsonb;
CREATE INDEX kittens_retained_cat_id_idx ON public.kittens(retained_cat_id);
CREATE OR REPLACE FUNCTION public.retained_cat_name(_name text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT regexp_replace(lower(regexp_replace(regexp_replace(normalize(coalesce(_name,''), NFKC), '^.*?([[:alpha:]]{1,4}\*)', '\1'), '(^|\s)(P?SC|P?SP|P?GIC|P?GIP|P?IC|P?IP|P?CH|P?PR|KCH|JCH|EC|EP|JW|DSM|DVM|DSW|DM|NW|IW|SW|WW|NSW|WCH|RW|BW)([.,]?)(\s|$)', ' ', 'g')), '[^[:alnum:]]', '', 'g');
$$;
CREATE OR REPLACE FUNCTION public.retained_cat_candidates(_name text, _birth_date date DEFAULT NULL, _registration_number text DEFAULT NULL, _chip_number text DEFAULT NULL) RETURNS TABLE(id uuid,name text,date_of_birth date,gender text,color text,ems_code text,registration_number text,updated_at timestamptz) LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT c.id,c.name,c.date_of_birth,c.gender,c.color,c.ems_code,c.registration_number,c.updated_at FROM public.cats c
 WHERE c.user_id=(select auth.uid()) AND c.loan_status='own' AND (
 (public.retained_cat_name(c.name)<>'' AND public.retained_cat_name(c.name)=public.retained_cat_name(_name))
 OR (nullif(trim(_registration_number),'') IS NOT NULL AND lower(trim(c.registration_number))=lower(trim(_registration_number)))
 OR (nullif(trim(_chip_number),'') IS NOT NULL AND EXISTS (SELECT 1 FROM public.cat_health_records h WHERE h.cat_id=c.id AND h.user_id=(select auth.uid()) AND regexp_replace(h.chip_number,'\s','','g')=regexp_replace(_chip_number,'\s','','g')))) ORDER BY c.id;
$$;
REVOKE ALL ON FUNCTION public.retained_cat_candidates(text,date,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.retained_cat_candidates(text,date,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.validate_retained_kitten_choice() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE born date; target public.cats%ROWTYPE;
BEGIN
 IF auth.uid() IS DISTINCT FROM NEW.user_id THEN
  IF (TG_OP='INSERT' AND (NEW.retention_choice IS NOT NULL OR NEW.retained_cat_id IS NOT NULL)) OR (TG_OP='UPDATE' AND (NEW.retention_choice IS DISTINCT FROM OLD.retention_choice OR NEW.retained_cat_id IS DISTINCT FROM OLD.retained_cat_id)) THEN RAISE EXCEPTION 'Only the owner can link a kitten' USING ERRCODE='42501'; END IF;
  RETURN NEW;
 END IF;
 IF NEW.status IS DISTINCT FROM 'keeping' OR NEW.name IS NULL OR NEW.gender IS NULL OR NEW.complication_type IN ('stillborn','deceased','died') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND OLD.retained_cat_id IS NOT NULL THEN
  IF NEW.retained_cat_id IS DISTINCT FROM OLD.retained_cat_id THEN RAISE EXCEPTION 'Existing kitten link must be preserved'; END IF;
  RETURN NEW;
 END IF;
 SELECT id INTO NEW.retained_cat_id FROM public.cats WHERE source_kitten_id=NEW.id AND user_id=NEW.user_id;
 IF NEW.retained_cat_id IS NOT NULL THEN RETURN NEW; END IF;
 SELECT birth_date INTO born FROM public.litters WHERE id=NEW.litter_id AND user_id=NEW.user_id;
 IF NEW.retention_choice->>'action' = 'link' THEN
  SELECT * INTO target FROM public.cats WHERE id=(NEW.retention_choice->>'catId')::uuid AND user_id=NEW.user_id AND loan_status='own' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'You can only link your own cats' USING ERRCODE='42501'; END IF;
  IF target.updated_at IS DISTINCT FROM (NEW.retention_choice->>'updatedAt')::timestamptz THEN RAISE EXCEPTION 'The cat changed; check the information again'; END IF;
  NEW.retained_cat_id := target.id;
 ELSIF NEW.retention_choice->>'action' IS DISTINCT FROM 'new' AND EXISTS (SELECT 1 FROM public.retained_cat_candidates(NEW.name,born,NULL,NULL)) THEN
  RAISE EXCEPTION 'RETAINED_CAT_DECISION_REQUIRED: confirm link or create new cat';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_retained_kitten_choice() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_retained_kitten_choice BEFORE INSERT OR UPDATE ON public.kittens FOR EACH ROW EXECUTE FUNCTION public.validate_retained_kitten_choice();
CREATE OR REPLACE FUNCTION public.promote_retained_kitten() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE linked_id uuid; born date; kitten_breed text; inline_images text[]; keep jsonb;
BEGIN
 IF NEW.status IS DISTINCT FROM 'keeping' OR auth.uid() IS DISTINCT FROM NEW.user_id THEN RETURN NEW; END IF;
 IF NEW.name IS NULL OR length(trim(NEW.name))=0 OR NEW.gender IS NULL OR NEW.gender NOT IN ('male','female') OR NEW.complication_type IN ('stillborn','deceased','died') THEN RETURN NEW; END IF;
 SELECT l.birth_date,coalesce(c.breed,'NEM') INTO born,kitten_breed FROM public.litters l LEFT JOIN public.cats c ON c.id=l.mother_id WHERE l.id=NEW.litter_id AND l.user_id=NEW.user_id;
 SELECT id INTO linked_id FROM public.cats WHERE source_kitten_id=NEW.id AND user_id=NEW.user_id;
 IF linked_id IS NOT NULL THEN RETURN NEW; END IF;
 IF NEW.retained_cat_id IS NOT NULL THEN
  IF TG_OP='UPDATE' AND OLD.retained_cat_id IS NOT NULL THEN RETURN NEW; END IF;
  keep := coalesce(NEW.retention_choice->'useKitten','{}'::jsonb);
  UPDATE public.cats SET
    source_kitten_id=coalesce(source_kitten_id,NEW.id),
    name=CASE WHEN keep->>'name'='true' THEN trim(NEW.name) ELSE name END,
    gender=CASE WHEN keep->>'gender'='true' THEN NEW.gender ELSE gender END,
    date_of_birth=CASE WHEN keep->>'birthDate'='true' THEN born ELSE date_of_birth END,
    color=CASE WHEN keep->>'color'='true' THEN NEW.color ELSE color END,
    ems_code=CASE WHEN keep->>'emsCode'='true' THEN NEW.ems_code ELSE ems_code END
  WHERE id=NEW.retained_cat_id AND user_id=NEW.user_id;
 ELSE
  SELECT array_agg(i) INTO inline_images FROM unnest(coalesce(NEW.images,'{}'::text[])) AS i WHERE i LIKE 'data:%' OR i LIKE 'http%';
  INSERT INTO public.cats(user_id,source_kitten_id,name,breed,gender,date_of_birth,color,ems_code,images,notes,retired,loan_status)
  VALUES (NEW.user_id,NEW.id,trim(NEW.name),coalesce(kitten_breed,'NEM'),NEW.gender,born,NEW.color,NEW.ems_code,inline_images,NEW.notes,false,'own') RETURNING id INTO linked_id;
  UPDATE public.kittens SET retained_cat_id=linked_id WHERE id=NEW.id AND user_id=NEW.user_id;
 END IF;
 RETURN NEW;
END $$;