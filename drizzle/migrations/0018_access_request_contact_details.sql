alter table public.access_requests
  add column if not exists full_name text,
  add column if not exists breeds text;