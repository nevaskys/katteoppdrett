DROP POLICY "Own health records: read" ON public.cat_health_records;
DROP POLICY "Own health records: insert" ON public.cat_health_records;
DROP POLICY "Own health records: update" ON public.cat_health_records;
DROP POLICY "Own health records: delete" ON public.cat_health_records;
CREATE POLICY "Own health records: read" ON public.cat_health_records FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own health records: insert" ON public.cat_health_records FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND cat_id IN (SELECT c.id FROM public.cats c WHERE c.user_id = (select auth.uid())));
CREATE POLICY "Own health records: update" ON public.cat_health_records FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id AND cat_id IN (SELECT c.id FROM public.cats c WHERE c.user_id = (select auth.uid())));
CREATE POLICY "Own health records: delete" ON public.cat_health_records FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);