CREATE POLICY "kitten_photos_select_own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'kitten-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "kitten_photos_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'kitten-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "kitten_photos_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'kitten-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.promote_retained_kitten() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE linked_id uuid; born date; kitten_breed text; inline_images text[];
BEGIN
 IF NEW.status IS DISTINCT FROM 'keeping' THEN RETURN NEW; END IF;
 IF NEW.name IS NULL OR length(trim(NEW.name)) = 0 OR NEW.gender IS NULL OR NEW.gender NOT IN ('male', 'female') THEN RETURN NEW; END IF;
 IF NEW.complication_type IN ('stillborn', 'deceased', 'died') THEN RETURN NEW; END IF;
 SELECT l.birth_date, COALESCE(c.breed, 'NEM') INTO born, kitten_breed FROM public.litters l LEFT JOIN public.cats c ON c.id = l.mother_id WHERE l.id = NEW.litter_id AND l.user_id = NEW.user_id;
 SELECT id INTO linked_id FROM public.cats WHERE source_kitten_id = NEW.id AND user_id = NEW.user_id;
 IF linked_id IS NOT NULL THEN RETURN NEW; END IF;
 SELECT id INTO linked_id FROM public.cats WHERE user_id = NEW.user_id AND source_kitten_id IS NULL AND lower(trim(name)) = lower(trim(NEW.name)) AND gender = NEW.gender AND date_of_birth = born ORDER BY created_at LIMIT 1;
 IF linked_id IS NOT NULL THEN
   UPDATE public.cats SET source_kitten_id = NEW.id WHERE id = linked_id AND user_id = NEW.user_id;
 ELSE
   -- Storage paths (kitten-photos) cannot be shown on the cat row; only inline or absolute images follow.
   SELECT array_agg(i) INTO inline_images FROM unnest(COALESCE(NEW.images, '{}'::text[])) AS i WHERE i LIKE 'data:%' OR i LIKE 'http%';
   INSERT INTO public.cats(user_id, source_kitten_id, name, breed, gender, date_of_birth, color, ems_code, images, notes, retired, loan_status)
   VALUES (NEW.user_id, NEW.id, trim(NEW.name), COALESCE(kitten_breed, 'NEM'), NEW.gender, born, NEW.color, NEW.ems_code, inline_images, NEW.notes, false, 'own');
 END IF;
 RETURN NEW;
END $$;