CREATE TABLE public.airport_docs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  icao text NOT NULL,
  source text NOT NULL DEFAULT 'jeppesen',
  path text NOT NULL,
  pages integer NOT NULL DEFAULT 0,
  bytes bigint NOT NULL DEFAULT 0,
  sha256 text NOT NULL DEFAULT '',
  uploaded_by uuid,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (icao, source)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.airport_docs TO authenticated;
GRANT ALL ON public.airport_docs TO service_role;
ALTER TABLE public.airport_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY airport_docs_read ON public.airport_docs FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'dispatcher')));
CREATE POLICY airport_docs_insert ON public.airport_docs FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_docs_update ON public.airport_docs FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_docs_delete ON public.airport_docs FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.airport_doc_pages (
  doc_id uuid NOT NULL REFERENCES public.airport_docs(id) ON DELETE CASCADE,
  page integer NOT NULL,
  icao text NOT NULL,
  kind text NOT NULL DEFAULT 'other',
  chart_id text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  eff text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  hash text NOT NULL DEFAULT '',
  PRIMARY KEY (doc_id, page)
);
CREATE INDEX airport_doc_pages_icao_idx ON public.airport_doc_pages (icao, page);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.airport_doc_pages TO authenticated;
GRANT ALL ON public.airport_doc_pages TO service_role;
ALTER TABLE public.airport_doc_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY airport_doc_pages_read ON public.airport_doc_pages FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'dispatcher')));
CREATE POLICY airport_doc_pages_insert ON public.airport_doc_pages FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_doc_pages_update ON public.airport_doc_pages FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_doc_pages_delete ON public.airport_doc_pages FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.airport_doc_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  icao text NOT NULL,
  title text NOT NULL,
  quote text NOT NULL DEFAULT '',
  page integer,
  chart_id text NOT NULL DEFAULT '',
  page_hash text NOT NULL DEFAULT '',
  severity text NOT NULL DEFAULT 'amber',
  cond jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'suggested',
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX airport_doc_rules_icao_idx ON public.airport_doc_rules (icao, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.airport_doc_rules TO authenticated;
GRANT ALL ON public.airport_doc_rules TO service_role;
ALTER TABLE public.airport_doc_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY airport_doc_rules_read ON public.airport_doc_rules FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'dispatcher')));
CREATE POLICY airport_doc_rules_insert ON public.airport_doc_rules FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_doc_rules_update ON public.airport_doc_rules FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_doc_rules_delete ON public.airport_doc_rules FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY airport_docs_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'airport-docs' AND ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'dispatcher'))));
CREATE POLICY airport_docs_files_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'airport-docs' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_docs_files_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'airport-docs' AND (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (bucket_id = 'airport-docs' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY airport_docs_files_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'airport-docs' AND (select public.has_role((select auth.uid()), 'admin')));