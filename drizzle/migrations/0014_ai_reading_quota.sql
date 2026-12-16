CREATE TABLE public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  used_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_user_used_at_idx ON public.ai_usage (user_id, used_at);
GRANT SELECT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own readings" ON public.ai_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.ai_quota (
  user_id uuid PRIMARY KEY,
  monthly_limit integer NOT NULL DEFAULT 20 CHECK (monthly_limit >= 0),
  requested_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_quota TO authenticated;
GRANT ALL ON public.ai_quota TO service_role;
ALTER TABLE public.ai_quota ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own quota" ON public.ai_quota FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

-- Month's use, allowance and whether the user is exempt (administrators are).
CREATE OR REPLACE FUNCTION public.ai_quota_status(_user_id uuid)
RETURNS TABLE (used integer, monthly_limit integer, unlimited boolean, requested_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (SELECT count(*)::integer FROM public.ai_usage u
      WHERE u.user_id = _user_id AND u.used_at >= date_trunc('month', now())),
    COALESCE((SELECT q.monthly_limit FROM public.ai_quota q WHERE q.user_id = _user_id), 20),
    public.has_role(_user_id, 'admin'::public.app_role),
    (SELECT q.requested_at FROM public.ai_quota q WHERE q.user_id = _user_id)
$$;
REVOKE EXECUTE ON FUNCTION public.ai_quota_status(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_quota_status(uuid) TO service_role;

-- Counts one reading when it is within the allowance; returns false when the month is used up.
CREATE OR REPLACE FUNCTION public.consume_ai_reading(_user_id uuid, _kind text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s record;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(_user_id::text));
  SELECT * INTO s FROM public.ai_quota_status(_user_id);
  IF NOT s.unlimited AND s.used >= s.monthly_limit THEN
    RETURN false;
  END IF;
  INSERT INTO public.ai_usage (user_id, kind) VALUES (_user_id, _kind);
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.consume_ai_reading(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_reading(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.my_ai_quota()
RETURNS TABLE (used integer, monthly_limit integer, unlimited boolean, requested_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.ai_quota_status(auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.my_ai_quota() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_ai_quota() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.request_more_ai_readings()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  INSERT INTO public.ai_quota (user_id, requested_at) VALUES (auth.uid(), now())
  ON CONFLICT (user_id) DO UPDATE SET requested_at = now(), updated_at = now();
END $$;
REVOKE EXECUTE ON FUNCTION public.request_more_ai_readings() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_more_ai_readings() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_ai_quota_overview()
RETURNS TABLE (user_id uuid, email text, cattery_name text, used integer, monthly_limit integer, requested_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'admin only';
  END IF;
  RETURN QUERY
  SELECT a.id, a.email::text, p.cattery_name, s.used, s.monthly_limit, s.requested_at
  FROM auth.users a
  LEFT JOIN public.profiles p ON p.user_id = a.id
  CROSS JOIN LATERAL public.ai_quota_status(a.id) s
  WHERE NOT s.unlimited
  ORDER BY s.requested_at DESC NULLS LAST, a.email;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_ai_quota_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_ai_quota_overview() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_ai_quota(_user_id uuid, _limit integer)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'admin only';
  END IF;
  IF _limit IS NULL OR _limit < 0 OR _limit > 100000 THEN
    RAISE EXCEPTION 'invalid limit';
  END IF;
  INSERT INTO public.ai_quota (user_id, monthly_limit) VALUES (_user_id, _limit)
  ON CONFLICT (user_id) DO UPDATE SET monthly_limit = _limit, requested_at = NULL, updated_at = now();
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_ai_quota(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ai_quota(uuid, integer) TO authenticated, service_role;