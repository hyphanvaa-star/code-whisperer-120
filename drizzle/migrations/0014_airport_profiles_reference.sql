CREATE TABLE public.airport_profiles (
  icao text PRIMARY KEY CHECK (icao ~ '^[A-Z]{4}$'),
  iata text NOT NULL DEFAULT '',
  airport_name text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  fir text NOT NULL DEFAULT '',
  arff text NOT NULL DEFAULT '',
  longest_runway_m integer,
  has_runways boolean NOT NULL DEFAULT false,
  capture_date date NOT NULL,
  profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision bigint NOT NULL DEFAULT 1,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.airport_profiles TO authenticated;
GRANT ALL ON public.airport_profiles TO service_role;
ALTER TABLE public.airport_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY airport_profiles_read ON public.airport_profiles FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'dispatcher')));
CREATE POLICY airport_profiles_insert ON public.airport_profiles FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_profiles_update ON public.airport_profiles FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX airport_profiles_country_icao_idx ON public.airport_profiles(country, icao);
CREATE OR REPLACE FUNCTION public.save_airport_profiles(_rows jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE r jsonb; current_row public.airport_profiles; results jsonb := '[]'::jsonb; expected bigint;
BEGIN
  IF NOT (select public.has_role((select auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Chỉ Admin được sửa Airport Info'; END IF;
  IF jsonb_typeof(_rows) <> 'array' OR jsonb_array_length(_rows) > 500 THEN RAISE EXCEPTION 'Invalid airport batch'; END IF;
  FOR r IN SELECT value FROM jsonb_array_elements(_rows) LOOP
    PERFORM pg_advisory_xact_lock(hashtext('airport_profiles:' || (r->>'icao')));
    SELECT * INTO current_row FROM public.airport_profiles WHERE icao = r->>'icao' FOR UPDATE;
    expected := (r->>'expected_revision')::bigint;
    IF coalesce(current_row.revision, 0) <> expected THEN
      results := results || jsonb_build_array(jsonb_build_object('icao',r->>'icao','status','conflict'));
      CONTINUE;
    END IF;
    IF current_row.capture_date IS NOT NULL AND (r->>'capture_date')::date < current_row.capture_date THEN
      results := results || jsonb_build_array(jsonb_build_object('icao',r->>'icao','status','older'));
      CONTINUE;
    END IF;
    INSERT INTO public.airport_profiles(icao,iata,airport_name,country,fir,arff,longest_runway_m,has_runways,capture_date,profile,overrides,revision,updated_by)
    VALUES(r->>'icao',coalesce(r->>'iata',''),coalesce(r->>'airport_name',''),coalesce(r->>'country',''),coalesce(r->>'fir',''),coalesce(r->>'arff',''),(r->>'longest_runway_m')::integer,coalesce((r->>'has_runways')::boolean,false),(r->>'capture_date')::date,r->'profile',coalesce(r->'overrides','{}'::jsonb),expected+1,auth.uid())
    ON CONFLICT (icao) DO UPDATE SET iata=excluded.iata,airport_name=excluded.airport_name,country=excluded.country,fir=excluded.fir,arff=excluded.arff,longest_runway_m=excluded.longest_runway_m,has_runways=excluded.has_runways,capture_date=excluded.capture_date,profile=excluded.profile,overrides=excluded.overrides,revision=excluded.revision,updated_by=excluded.updated_by,updated_at=now();
    results := results || jsonb_build_array(jsonb_build_object('icao',r->>'icao','status','saved','revision',expected+1));
  END LOOP;
  RETURN results;
END $$;
REVOKE ALL ON FUNCTION public.save_airport_profiles(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_airport_profiles(jsonb) TO authenticated, service_role;