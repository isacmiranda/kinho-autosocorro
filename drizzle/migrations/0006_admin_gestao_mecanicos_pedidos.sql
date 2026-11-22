CREATE OR REPLACE FUNCTION public.admin_update_mechanic(_id uuid, _nome text, _telefone text, _email text, _regiao text, _equipamento text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF length(trim(coalesce(_nome,''))) < 2 THEN RAISE EXCEPTION 'nome obrigatorio'; END IF;
  UPDATE public.mechanics SET nome = trim(_nome),
    telefone = nullif(regexp_replace(coalesce(_telefone,''), '\D', '', 'g'), ''),
    email = nullif(lower(trim(coalesce(_email,''))), ''),
    regiao = nullif(trim(coalesce(_regiao,'')), ''),
    equipamento = nullif(trim(coalesce(_equipamento,'')), '')
  WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'mecanico nao encontrado'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_mechanic(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT user_id INTO uid FROM public.mechanics WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'mecanico nao encontrado'; END IF;
  DELETE FROM public.dispatch_offers WHERE mechanic_id = _id;
  UPDATE public.orders SET mechanic_id = NULL WHERE mechanic_id = _id;
  UPDATE public.technical_visits SET mechanic_id = NULL WHERE mechanic_id = _id;
  UPDATE public.reviews SET mechanic_id = NULL WHERE mechanic_id = _id;
  DELETE FROM public.mechanics WHERE id = _id;
  IF uid IS NOT NULL THEN DELETE FROM public.user_roles WHERE user_id = uid AND role = 'mecanico'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_order(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE mid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT mechanic_id INTO mid FROM public.orders WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'chamado nao encontrado'; END IF;
  DELETE FROM public.order_items WHERE order_id = _id;
  DELETE FROM public.order_events WHERE order_id = _id;
  DELETE FROM public.dispatch_offers WHERE order_id = _id;
  DELETE FROM public.reviews WHERE order_id = _id;
  DELETE FROM public.consents WHERE order_id = _id;
  UPDATE public.technical_visits SET order_id = NULL WHERE order_id = _id;
  DELETE FROM public.orders WHERE id = _id;
  IF mid IS NOT NULL THEN
    UPDATE public.mechanics SET status_disponibilidade = 'online' WHERE id = mid AND status_disponibilidade = 'ocupado'
      AND NOT EXISTS (SELECT 1 FROM public.orders WHERE mechanic_id = mid AND status IN ('aceito','a_caminho','no_local','em_atendimento'));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_create_order(_nome text, _telefone text, _veiculo jsonb, _endereco text, _problema text, _total numeric, _forma public.payment_method)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE oid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF length(trim(coalesce(_nome,''))) < 2 THEN RAISE EXCEPTION 'nome obrigatorio'; END IF;
  INSERT INTO public.orders (customer_nome, customer_telefone, veiculo, endereco, descricao_problema, subtotal, total, forma_pagamento, status)
  VALUES (trim(_nome), regexp_replace(coalesce(_telefone,''), '\D', '', 'g'), coalesce(_veiculo, '{}'::jsonb),
    nullif(trim(coalesce(_endereco,'')), ''), nullif(trim(coalesce(_problema,'')), ''), coalesce(_total,0), coalesce(_total,0), _forma, 'fila_admin')
  RETURNING id INTO oid;
  RETURN oid;
END $$;

REVOKE ALL ON FUNCTION public.admin_update_mechanic(uuid,text,text,text,text,text), public.admin_delete_mechanic(uuid), public.admin_delete_order(uuid), public.admin_create_order(text,text,jsonb,text,text,numeric,public.payment_method) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_mechanic(uuid,text,text,text,text,text), public.admin_delete_mechanic(uuid), public.admin_delete_order(uuid), public.admin_create_order(text,text,jsonb,text,text,numeric,public.payment_method) TO authenticated;