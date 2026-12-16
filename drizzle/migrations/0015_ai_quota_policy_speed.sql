DROP POLICY "Users can view own readings" ON public.ai_usage;
CREATE POLICY "Users can view own readings" ON public.ai_usage FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));
DROP POLICY "Users can view own quota" ON public.ai_quota;
CREATE POLICY "Users can view own quota" ON public.ai_quota FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));