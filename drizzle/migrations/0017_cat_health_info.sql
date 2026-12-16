ALTER TABLE public.cats
  ADD COLUMN health_tests jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN health_notes text;