GRANT INSERT, DELETE ON public.user_roles TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  admins jsonb;
BEGIN
  INSERT INTO public.profiles (id, nome, telefone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'telefone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'cliente') ON CONFLICT DO NOTHING;
  SELECT valor INTO admins FROM public.app_settings WHERE chave = 'admin_emails';
  IF admins IS NOT NULL AND jsonb_typeof(admins) = 'array' AND NEW.email IS NOT NULL
     AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(admins) e WHERE lower(e) = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_assign_order(_order_id uuid, _mechanic_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.mechanics WHERE id = _mechanic_id AND status_cadastro = 'aprovado') THEN
    RAISE EXCEPTION 'mecanico nao aprovado';
  END IF;
  UPDATE public.orders SET mechanic_id = _mechanic_id, status = 'aceito', aceito_em = now()
  WHERE id = _order_id AND status IN ('solicitado','procurando','fila_admin');
  IF NOT FOUND THEN RAISE EXCEPTION 'chamado nao pode ser atribuido'; END IF;
  UPDATE public.dispatch_offers SET status = 'expirada', responded_at = now()
  WHERE order_id = _order_id AND status = 'pendente';
  UPDATE public.mechanics SET status_disponibilidade = 'ocupado', last_assigned_at = now() WHERE id = _mechanic_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_assign_order(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_assign_order(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_mechanic_status(_mechanic_id uuid, _status public.mechanic_reg_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.mechanics
  SET status_cadastro = _status,
      status_disponibilidade = CASE WHEN _status = 'aprovado' THEN status_disponibilidade ELSE 'offline' END
  WHERE id = _mechanic_id
  RETURNING user_id INTO uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'mecanico nao encontrado'; END IF;
  IF uid IS NOT NULL THEN
    IF _status = 'aprovado' THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'mecanico') ON CONFLICT DO NOTHING;
    ELSE
      DELETE FROM public.user_roles WHERE user_id = uid AND role = 'mecanico';
    END IF;
  END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_mechanic_status(uuid, public.mechanic_reg_status) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_mechanic_status(uuid, public.mechanic_reg_status) TO authenticated;