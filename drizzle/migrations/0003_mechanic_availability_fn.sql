CREATE OR REPLACE FUNCTION public.set_my_availability(_status public.mechanic_availability, _lat double precision DEFAULT NULL, _lng double precision DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.mechanics SET status_disponibilidade = _status,
    lat = COALESCE(_lat, lat), lng = COALESCE(_lng, lng), updated_at = now()
  WHERE user_id = auth.uid() AND status_cadastro = 'aprovado';
END $$;
REVOKE ALL ON FUNCTION public.set_my_availability(public.mechanic_availability, double precision, double precision) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_my_availability(public.mechanic_availability, double precision, double precision) TO authenticated;