ALTER TABLE public.technical_visits
  ADD COLUMN IF NOT EXISTS laudo text,
  ADD COLUMN IF NOT EXISTS orcamento jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS orcamento_total numeric,
  ADD COLUMN IF NOT EXISTS resposta_cliente_em timestamptz;

CREATE OR REPLACE FUNCTION public.purge_old_personal_data()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer := 0; c integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  UPDATE public.orders SET lat = NULL, lng = NULL, fotos = '{}'
   WHERE created_at < now() - interval '90 days' AND (lat IS NOT NULL OR cardinality(fotos) > 0);
  GET DIAGNOSTICS c = ROW_COUNT; n := n + c;
  UPDATE public.technical_visits SET lat = NULL, lng = NULL, fotos = '{}', video = NULL
   WHERE created_at < now() - interval '90 days' AND (lat IS NOT NULL OR cardinality(fotos) > 0 OR video IS NOT NULL);
  GET DIAGNOSTICS c = ROW_COUNT; n := n + c;
  RETURN n;
END; $$;
REVOKE ALL ON FUNCTION public.purge_old_personal_data() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.purge_old_personal_data() TO authenticated, service_role;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('kinho-purge-90d', '15 6 * * *', 'select public.purge_old_personal_data()');
  END IF;
END $$;