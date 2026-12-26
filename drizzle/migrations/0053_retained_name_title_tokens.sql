CREATE OR REPLACE FUNCTION public.retained_cat_name(_name text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 WITH prepared AS (SELECT regexp_replace(normalize(coalesce(_name,''), NFKC),'^.*?([[:alpha:]]{1,4}\*|\([[:alpha:]]{1,4}\))','\1') AS name),
 tokens AS (SELECT token,ord FROM prepared,regexp_split_to_table(name,'\s+') WITH ORDINALITY AS t(token,ord)),
 cleaned AS (SELECT string_agg(token,' ' ORDER BY ord) AS name FROM tokens WHERE upper(regexp_replace(token,'[.,]','','g')) !~ '^(P?SC|P?SP|P?GIC|P?GIP|P?IC|P?IP|P?CH|P?PR|KCH|JCH|EC|EP|JW|DSM|DVM|DSW|DM|NW|IW|SW|WW|NSW|WCH|RW|BW)$')
 SELECT regexp_replace(lower(coalesce(name,'')),'[^[:alnum:]]','','g') FROM cleaned;
$$;