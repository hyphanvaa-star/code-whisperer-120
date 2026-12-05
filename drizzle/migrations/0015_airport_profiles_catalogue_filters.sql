ALTER TABLE public.airport_profiles
  ADD COLUMN arff_cat smallint GENERATED ALWAYS AS (
    CASE WHEN substring(arff from '^(?:[Ff]ire\s+|YES,\s*(?:ICAO\s+)?CAT\s*:?\s*)?(\d{1,2})(?!\d)')::smallint BETWEEN 1 AND 10
         THEN substring(arff from '^(?:[Ff]ire\s+|YES,\s*(?:ICAO\s+)?CAT\s*:?\s*)?(\d{1,2})(?!\d)')::smallint END
  ) STORED;

CREATE INDEX airport_profiles_arff_cat_idx ON public.airport_profiles (arff_cat);
CREATE INDEX airport_profiles_longest_runway_idx ON public.airport_profiles (longest_runway_m);

CREATE OR REPLACE FUNCTION public.airport_profile_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM public.airport_profiles),
    'with_runways', (SELECT count(*) FROM public.airport_profiles WHERE has_runways),
    'with_arff', (SELECT count(*) FROM public.airport_profiles WHERE arff <> ''),
    'capture_date', (SELECT max(capture_date) FROM public.airport_profiles),
    'countries', coalesce((SELECT jsonb_agg(jsonb_build_object('country', country, 'n', n) ORDER BY country)
                  FROM (SELECT country, count(*) AS n FROM public.airport_profiles WHERE country <> '' GROUP BY country) c), '[]'::jsonb)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.airport_profile_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.airport_profile_stats() TO authenticated, service_role;