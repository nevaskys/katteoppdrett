CREATE OR REPLACE FUNCTION public.retained_cat_candidates(_name text, _birth_date date DEFAULT NULL, _registration_number text DEFAULT NULL, _chip_number text DEFAULT NULL) RETURNS TABLE(id uuid,name text,date_of_birth date,gender text,color text,ems_code text,registration_number text,updated_at timestamptz) LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT c.id,c.name,c.date_of_birth,c.gender,c.color,c.ems_code,c.registration_number,c.updated_at FROM public.cats c
 WHERE c.user_id=(select auth.uid()) AND c.loan_status='own' AND (
 (public.retained_cat_name(c.name)<>'' AND public.retained_cat_name(c.name)=public.retained_cat_name(_name))
 OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id=(select auth.uid()) AND nullif(trim(p.cattery_name),'') IS NOT NULL AND public.retained_cat_name(c.name)=public.retained_cat_name(CASE WHEN nullif(trim(p.cattery_prefix),'') IS NULL THEN p.cattery_name ELSE p.cattery_prefix||'*'||p.cattery_name END ||' '||_name))
 OR (nullif(trim(_registration_number),'') IS NOT NULL AND lower(trim(c.registration_number))=lower(trim(_registration_number)))
 OR (nullif(trim(_chip_number),'') IS NOT NULL AND EXISTS (SELECT 1 FROM public.cat_health_records h WHERE h.cat_id=c.id AND h.user_id=(select auth.uid()) AND regexp_replace(h.chip_number,'\s','','g')=regexp_replace(_chip_number,'\s','','g')))) ORDER BY c.id;
$$;