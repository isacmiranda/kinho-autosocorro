
-- ENUMS
CREATE TYPE public.app_role AS ENUM ('cliente','mecanico','admin');
CREATE TYPE public.mechanic_reg_status AS ENUM ('pendente','aprovado','reprovado','bloqueado');
CREATE TYPE public.mechanic_availability AS ENUM ('online','ocupado','offline');
CREATE TYPE public.item_kind AS ENUM ('produto','servico');
CREATE TYPE public.order_urgency AS ENUM ('imediato','agendado');
CREATE TYPE public.order_status AS ENUM ('solicitado','procurando','aceito','a_caminho','no_local','em_atendimento','concluido','cancelado','fila_admin');
CREATE TYPE public.payment_method AS ENUM ('pix','cartao_local','dinheiro_local');
CREATE TYPE public.payment_status AS ENUM ('pendente','aguardando_confirmacao','pago','cancelado');
CREATE TYPE public.order_item_kind AS ENUM ('catalogo','avulso','locomocao','instalacao');
CREATE TYPE public.offer_status AS ENUM ('pendente','aceita','recusada','expirada');
CREATE TYPE public.visit_status AS ENUM ('recebida','em_triagem','agendada','visita_realizada','orcamento_enviado','aprovado','recusado','em_execucao','cancelada');
CREATE TYPE public.data_request_type AS ENUM ('confirmacao','acesso','correcao','anonimizacao','exclusao','portabilidade','revogacao');
CREATE TYPE public.data_request_status AS ENUM ('aberta','em_andamento','concluida','negada');

-- updated_at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text,
  telefone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- USER ROLES
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manages roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, telefone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'telefone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'cliente') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- CATALOG
CREATE TABLE public.service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  nome text NOT NULL,
  descricao text,
  icone text NOT NULL DEFAULT 'wrench',
  ordem int NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  sob_orcamento boolean NOT NULL DEFAULT false,
  atendimento_externo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.service_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_categories TO authenticated;
GRANT ALL ON public.service_categories TO service_role;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active categories" ON public.service_categories FOR SELECT TO anon, authenticated USING (ativo OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manages categories" ON public.service_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.service_categories(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  tipo public.item_kind NOT NULL DEFAULT 'servico',
  preco_base numeric(10,2),
  permite_instalacao boolean NOT NULL DEFAULT false,
  imagem_url text,
  estoque int,
  ativo boolean NOT NULL DEFAULT true,
  ordem int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT preco_nao_negativo CHECK (preco_base IS NULL OR preco_base >= 0)
);
CREATE INDEX idx_services_category ON public.services(category_id, ordem);
GRANT SELECT ON public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active services" ON public.services FOR SELECT TO anon, authenticated USING (ativo OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manages services" ON public.services FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_services_updated BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SETTINGS
CREATE TABLE public.app_settings (
  chave text PRIMARY KEY,
  valor jsonb,
  publico boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads public settings" ON public.app_settings FOR SELECT TO anon, authenticated USING (publico OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manages settings" ON public.app_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- MECHANICS
CREATE TABLE public.mechanics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  nome text NOT NULL,
  telefone text,
  email text,
  cpf text,
  foto_url text,
  regiao text,
  equipamento text,
  categorias uuid[] NOT NULL DEFAULT '{}',
  status_cadastro public.mechanic_reg_status NOT NULL DEFAULT 'pendente',
  status_disponibilidade public.mechanic_availability NOT NULL DEFAULT 'offline',
  lat double precision,
  lng double precision,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0,
  rating_count int NOT NULL DEFAULT 0,
  last_assigned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_mechanics_avail ON public.mechanics(status_cadastro, status_disponibilidade);
GRANT SELECT, INSERT, UPDATE ON public.mechanics TO authenticated;
GRANT ALL ON public.mechanics TO service_role;
ALTER TABLE public.mechanics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mechanic reads own" ON public.mechanics FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic registers self" ON public.mechanics FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status_cadastro = 'pendente');
CREATE POLICY "admin manages mechanics" ON public.mechanics FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_mechanics_updated BEFORE UPDATE ON public.mechanics FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.current_mechanic_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.mechanics WHERE user_id = auth.uid() AND status_cadastro = 'aprovado' LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.count_available_mechanics()
RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM public.mechanics WHERE status_cadastro = 'aprovado' AND status_disponibilidade = 'online'
$$;
GRANT EXECUTE ON FUNCTION public.count_available_mechanics() TO anon, authenticated;

-- ORDERS
CREATE SEQUENCE public.order_number_seq START 1000;
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero bigint NOT NULL UNIQUE DEFAULT nextval('public.order_number_seq'),
  public_token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(24),'hex'),
  token_expires_at timestamptz NOT NULL DEFAULT (now() + interval '180 days'),
  customer_user_id uuid,
  customer_nome text NOT NULL,
  customer_telefone text NOT NULL,
  veiculo jsonb NOT NULL DEFAULT '{}'::jsonb,
  descricao_problema text,
  endereco text,
  cep text,
  referencia text,
  lat double precision,
  lng double precision,
  fotos text[] NOT NULL DEFAULT '{}',
  urgencia public.order_urgency NOT NULL DEFAULT 'imediato',
  agendado_para timestamptz,
  status public.order_status NOT NULL DEFAULT 'solicitado',
  mechanic_id uuid REFERENCES public.mechanics(id) ON DELETE SET NULL,
  forma_pagamento public.payment_method NOT NULL DEFAULT 'pix',
  status_pagamento public.payment_status NOT NULL DEFAULT 'pendente',
  troco_para numeric(10,2),
  comprovante_path text,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  desconto numeric(10,2) NOT NULL DEFAULT 0,
  desconto_motivo text,
  total numeric(10,2) NOT NULL DEFAULT 0,
  dispatch_round int NOT NULL DEFAULT 1,
  aceito_em timestamptz,
  concluido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_status ON public.orders(status, created_at DESC);
CREATE INDEX idx_orders_mechanic ON public.orders(mechanic_id);
CREATE INDEX idx_orders_phone ON public.orders(customer_telefone);
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all orders" ON public.orders FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic reads assigned orders" ON public.orders FOR SELECT TO authenticated USING (mechanic_id IS NOT NULL AND mechanic_id = public.current_mechanic_id());
CREATE POLICY "mechanic updates assigned orders" ON public.orders FOR UPDATE TO authenticated USING (mechanic_id IS NOT NULL AND mechanic_id = public.current_mechanic_id()) WITH CHECK (mechanic_id = public.current_mechanic_id());
CREATE POLICY "customer reads own orders" ON public.orders FOR SELECT TO authenticated USING (customer_user_id IS NOT NULL AND customer_user_id = auth.uid());
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  descricao text NOT NULL,
  detalhe text,
  quantidade int NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  valor_unitario numeric(10,2) NOT NULL DEFAULT 0 CHECK (valor_unitario >= 0),
  tipo public.order_item_kind NOT NULL DEFAULT 'catalogo',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all items" ON public.order_items FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic manages items of assigned" ON public.order_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.mechanic_id = public.current_mechanic_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.mechanic_id = public.current_mechanic_id()));
CREATE POLICY "customer reads own items" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_user_id = auth.uid()));

CREATE TABLE public.order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  status_de public.order_status,
  status_para public.order_status,
  ator text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_order_events_order ON public.order_events(order_id, created_at);
GRANT SELECT ON public.order_events TO authenticated;
GRANT ALL ON public.order_events TO service_role;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin reads events" ON public.order_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic reads events of assigned" ON public.order_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.mechanic_id = public.current_mechanic_id()));

-- status change audit
CREATE OR REPLACE FUNCTION public.log_order_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_events(order_id, tipo, status_para, ator) VALUES (NEW.id, 'criado', NEW.status, coalesce(auth.uid()::text,'sistema'));
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_events(order_id, tipo, status_de, status_para, ator) VALUES (NEW.id, 'status', OLD.status, NEW.status, coalesce(auth.uid()::text,'sistema'));
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status_pagamento IS DISTINCT FROM OLD.status_pagamento THEN
    INSERT INTO public.order_events(order_id, tipo, ator, payload) VALUES (NEW.id, 'pagamento', coalesce(auth.uid()::text,'sistema'), jsonb_build_object('de', OLD.status_pagamento, 'para', NEW.status_pagamento));
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_orders_audit AFTER INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.log_order_status();

-- DISPATCH OFFERS
CREATE TABLE public.dispatch_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  mechanic_id uuid NOT NULL REFERENCES public.mechanics(id) ON DELETE CASCADE,
  rodada int NOT NULL DEFAULT 1,
  status public.offer_status NOT NULL DEFAULT 'pendente',
  distancia_km numeric(8,2),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 seconds'),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_offers_mechanic ON public.dispatch_offers(mechanic_id, status);
CREATE INDEX idx_offers_order ON public.dispatch_offers(order_id);
GRANT SELECT ON public.dispatch_offers TO authenticated;
GRANT ALL ON public.dispatch_offers TO service_role;
ALTER TABLE public.dispatch_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin reads offers" ON public.dispatch_offers FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic reads own offers" ON public.dispatch_offers FOR SELECT TO authenticated USING (mechanic_id = public.current_mechanic_id());

-- REVIEWS
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  mechanic_id uuid REFERENCES public.mechanics(id) ON DELETE SET NULL,
  nota int NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin reads reviews" ON public.reviews FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic reads own reviews" ON public.reviews FOR SELECT TO authenticated USING (mechanic_id = public.current_mechanic_id());

CREATE OR REPLACE FUNCTION public.update_mechanic_rating()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.mechanic_id IS NOT NULL THEN
    UPDATE public.mechanics m SET
      rating_count = s.c, rating_avg = s.a
    FROM (SELECT count(*)::int c, coalesce(avg(nota),0)::numeric(3,2) a FROM public.reviews WHERE mechanic_id = NEW.mechanic_id) s
    WHERE m.id = NEW.mechanic_id;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_reviews_rating AFTER INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_mechanic_rating();

-- TECHNICAL VISITS
CREATE SEQUENCE public.visit_number_seq START 100;
CREATE TABLE public.technical_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE DEFAULT ('VT-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo','YYYY') || '-' || lpad(nextval('public.visit_number_seq')::text, 6, '0')),
  public_token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(24),'hex'),
  token_expires_at timestamptz NOT NULL DEFAULT (now() + interval '180 days'),
  customer_user_id uuid,
  customer_nome text NOT NULL,
  customer_telefone text NOT NULL,
  veiculo jsonb NOT NULL DEFAULT '{}'::jsonb,
  sintomas text[] NOT NULL DEFAULT '{}',
  descricao text NOT NULL,
  inicio text,
  frequencia text,
  ja_foi_outro_mecanico boolean,
  pode_rodar text,
  fotos text[] NOT NULL DEFAULT '{}',
  video text,
  local_visita text NOT NULL DEFAULT 'cliente',
  endereco text,
  cep text,
  lat double precision,
  lng double precision,
  janelas jsonb NOT NULL DEFAULT '[]'::jsonb,
  valor_visita numeric(10,2),
  status public.visit_status NOT NULL DEFAULT 'recebida',
  mechanic_id uuid REFERENCES public.mechanics(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.technical_visits TO authenticated;
GRANT ALL ON public.technical_visits TO service_role;
ALTER TABLE public.technical_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all visits" ON public.technical_visits FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "mechanic reads assigned visits" ON public.technical_visits FOR SELECT TO authenticated USING (mechanic_id IS NOT NULL AND mechanic_id = public.current_mechanic_id());
CREATE POLICY "mechanic updates assigned visits" ON public.technical_visits FOR UPDATE TO authenticated USING (mechanic_id IS NOT NULL AND mechanic_id = public.current_mechanic_id()) WITH CHECK (mechanic_id = public.current_mechanic_id());
CREATE TRIGGER trg_visits_updated BEFORE UPDATE ON public.technical_visits FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LGPD
CREATE TABLE public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  visit_id uuid REFERENCES public.technical_visits(id) ON DELETE SET NULL,
  user_id uuid,
  titular text NOT NULL,
  finalidade text NOT NULL,
  versao_texto text NOT NULL,
  aceito boolean NOT NULL,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.consents TO authenticated;
GRANT ALL ON public.consents TO service_role;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin reads consents" ON public.consents FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE SEQUENCE public.data_request_seq START 1;
CREATE TABLE public.data_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE DEFAULT ('LGPD-' || to_char(now() AT TIME ZONE 'America/Sao_Paulo','YYYY') || '-' || lpad(nextval('public.data_request_seq')::text, 6, '0')),
  titular_nome text NOT NULL,
  titular_contato text NOT NULL,
  tipo public.data_request_type NOT NULL,
  detalhes text,
  status public.data_request_status NOT NULL DEFAULT 'aberta',
  prazo date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date + 15),
  resposta text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.data_requests TO authenticated;
GRANT ALL ON public.data_requests TO service_role;
ALTER TABLE public.data_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin manages data requests" ON public.data_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_data_requests_updated BEFORE UPDATE ON public.data_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- DISPATCH LOGIC
CREATE OR REPLACE FUNCTION public.haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
RETURNS double precision LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

CREATE OR REPLACE FUNCTION public.dispatch_order(_order_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders%ROWTYPE;
  cats uuid[];
  chosen record;
  new_offer uuid;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = _order_id FOR UPDATE;
  IF NOT FOUND OR o.status NOT IN ('solicitado','procurando') THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.dispatch_offers WHERE order_id = _order_id AND status = 'pendente' AND expires_at > now()) THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(array_agg(DISTINCT s.category_id), '{}') INTO cats
  FROM public.order_items i JOIN public.services s ON s.id = i.service_id
  WHERE i.order_id = _order_id;

  LOOP
    SELECT m.id,
      CASE WHEN o.lat IS NOT NULL AND m.lat IS NOT NULL THEN public.haversine_km(o.lat, o.lng, m.lat, m.lng) END AS dist
    INTO chosen
    FROM public.mechanics m
    WHERE m.status_cadastro = 'aprovado'
      AND m.status_disponibilidade = 'online'
      AND (cardinality(cats) = 0 OR m.categorias && cats)
      AND NOT EXISTS (SELECT 1 FROM public.dispatch_offers d WHERE d.order_id = _order_id AND d.mechanic_id = m.id AND d.rodada = o.dispatch_round)
    ORDER BY dist ASC NULLS LAST, m.last_assigned_at ASC NULLS FIRST
    LIMIT 1;

    IF chosen.id IS NOT NULL THEN
      INSERT INTO public.dispatch_offers(order_id, mechanic_id, rodada, distancia_km)
      VALUES (_order_id, chosen.id, o.dispatch_round, chosen.dist) RETURNING id INTO new_offer;
      UPDATE public.orders SET status = 'procurando' WHERE id = _order_id AND status <> 'procurando';
      RETURN new_offer;
    END IF;

    IF o.dispatch_round >= 2 THEN
      UPDATE public.orders SET status = 'fila_admin' WHERE id = _order_id;
      RETURN NULL;
    END IF;
    -- next round only if someone was offered in this round (otherwise nobody is eligible)
    IF NOT EXISTS (SELECT 1 FROM public.dispatch_offers WHERE order_id = _order_id AND rodada = o.dispatch_round) THEN
      UPDATE public.orders SET status = 'fila_admin' WHERE id = _order_id;
      RETURN NULL;
    END IF;
    o.dispatch_round := o.dispatch_round + 1;
    UPDATE public.orders SET dispatch_round = o.dispatch_round WHERE id = _order_id;
  END LOOP;
END; $$;
REVOKE EXECUTE ON FUNCTION public.dispatch_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_order(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.process_order_dispatch(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.dispatch_offers SET status = 'expirada', responded_at = now()
  WHERE order_id = _order_id AND status = 'pendente' AND expires_at <= now();
  PERFORM public.dispatch_order(_order_id);
END; $$;
REVOKE EXECUTE ON FUNCTION public.process_order_dispatch(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_order_dispatch(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.respond_offer(_offer_id uuid, _accept boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  off public.dispatch_offers%ROWTYPE;
  me uuid := public.current_mechanic_id();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'not a mechanic'; END IF;
  SELECT * INTO off FROM public.dispatch_offers WHERE id = _offer_id FOR UPDATE;
  IF NOT FOUND OR off.mechanic_id <> me THEN RAISE EXCEPTION 'offer not found'; END IF;
  IF off.status <> 'pendente' OR off.expires_at <= now() THEN
    UPDATE public.dispatch_offers SET status = 'expirada', responded_at = now() WHERE id = _offer_id AND status = 'pendente';
    PERFORM public.dispatch_order(off.order_id);
    RETURN 'expirada';
  END IF;
  IF NOT _accept THEN
    UPDATE public.dispatch_offers SET status = 'recusada', responded_at = now() WHERE id = _offer_id;
    PERFORM public.dispatch_order(off.order_id);
    RETURN 'recusada';
  END IF;
  -- lock order and guarantee single acceptance
  UPDATE public.orders SET status = 'aceito', mechanic_id = me, aceito_em = now()
  WHERE id = off.order_id AND mechanic_id IS NULL AND status IN ('solicitado','procurando','fila_admin');
  IF NOT FOUND THEN
    UPDATE public.dispatch_offers SET status = 'expirada', responded_at = now() WHERE id = _offer_id;
    RETURN 'indisponivel';
  END IF;
  UPDATE public.dispatch_offers SET status = 'aceita', responded_at = now() WHERE id = _offer_id;
  UPDATE public.mechanics SET status_disponibilidade = 'ocupado', last_assigned_at = now() WHERE id = me;
  RETURN 'aceita';
END; $$;
REVOKE EXECUTE ON FUNCTION public.respond_offer(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_offer(uuid, boolean) TO authenticated;

-- when order concludes/cancels, free mechanic
CREATE OR REPLACE FUNCTION public.release_mechanic()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('concluido','cancelado') AND OLD.status NOT IN ('concluido','cancelado') AND NEW.mechanic_id IS NOT NULL THEN
    UPDATE public.mechanics SET status_disponibilidade = 'online' WHERE id = NEW.mechanic_id AND status_disponibilidade = 'ocupado';
    IF NEW.status = 'concluido' AND NEW.concluido_em IS NULL THEN NEW.concluido_em := now(); END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_orders_release BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.release_mechanic();

-- Realtime for mechanic/admin panels
ALTER PUBLICATION supabase_realtime ADD TABLE public.dispatch_offers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.mechanics;

-- SEED: CATALOG
INSERT INTO public.service_categories (slug, nome, descricao, icone, ordem, ativo, sob_orcamento, atendimento_externo) VALUES
 ('socorro-bateria','Socorro de bateria no local','Carga e troca de bateria onde você estiver.','battery-charging',1,true,false,true),
 ('acessorios','Acessórios','Itens para o seu veículo, com instalação disponível.','sparkles',2,true,false,true),
 ('oficina','Serviço na oficina','Kinho Mecânica: serviços sob orçamento.','wrench',3,true,true,false),
 ('pane-seca','Pane seca','Socorro para veículo sem combustível.','fuel',4,true,false,true);

INSERT INTO public.services (category_id, nome, descricao, tipo, preco_base, permite_instalacao, ordem)
SELECT c.id, v.nome, v.descricao, v.tipo::public.item_kind, v.preco, v.inst, v.ordem
FROM (VALUES
 ('socorro-bateria','Carga de bateria no local','Serviço de auto socorro com carga de bateria realizada no local. Indicado para veículos que não ligam por bateria descarregada.','servico',70.00::numeric,false,1),
 ('socorro-bateria','Bateria Moura 50 amperes','Bateria de 50 amperes. Fabricante Moura. 24 meses de garantia. Positivo direito.','produto',560.00,false,2),
 ('socorro-bateria','Bateria Moura 60 amperes','Bateria Moura 60 amperes. Positivo direito. 24 meses de garantia.','produto',560.00,false,3),
 ('socorro-bateria','Terminal de bateria','Terminal de bateria automotiva em metal cromado. Evita mau contato e falhas na partida. Indicado para substituição de terminais desgastados.','produto',25.00,false,4),
 ('socorro-bateria','Suporte de bateria','Suporte para fixação da bateria automotiva. Mantém a bateria firme, evitando movimentação e trepidação. Ajuda a prevenir danos nos cabos e no suporte da bateria.','produto',30.00,false,5),
 ('socorro-bateria','Desengripante','Desengripante para limpeza e proteção dos terminais da bateria. Ajuda a remover oxidação e melhorar o contato elétrico. Aplicação disponível.','produto',9.50,true,6),
 ('acessorios','Palheta limpador dianteiro','Palheta do limpador de para-brisa automotiva. Melhora a visibilidade e evita riscos no vidro. Diversos tamanhos disponíveis. Instalação disponível.','produto',55.00,true,1),
 ('oficina','Limpeza de bicos injetores',NULL,'servico',NULL,false,1),
 ('oficina','Correia dentada',NULL,'servico',NULL,false,2),
 ('oficina','Diagnóstico com scanner',NULL,'servico',NULL,false,3)
) AS v(slug, nome, descricao, tipo, preco, inst, ordem)
JOIN public.service_categories c ON c.slug = v.slug;

-- SEED: SETTINGS
INSERT INTO public.app_settings (chave, valor, publico) VALUES
 ('nome_negocio', '"Kinho Bateria e Auto Socorro"', true),
 ('atendimento_24h', 'true', true),
 ('whatsapp_plantao', '"551127292490"', true),
 ('endereco', '"Rua Maria Amália Lopes Azevedo, 2635, Vila Albertina, São Paulo - SP, CEP 02350-014"', true),
 ('locomocao_padrao', '80.00', true),
 ('locomocao_limites', '{"min": 0, "max": 200}', true),
 ('instalacao_padrao', '0', true),
 ('visita_tecnica_valor', 'null', true),
 ('retencao_dias_midia', '90', false),
 ('pix', '{"chave": "44239925000165", "tipo": "CNPJ", "beneficiario": "Franklin Marcondes", "banco": "C6 Bank", "cidade": "São Paulo"}', true),
 ('controlador', '{"razao_social": null, "cnpj": null, "email_dpo": null}', true);

-- SEED: DEMO MECHANICS (fictional, no login)
INSERT INTO public.mechanics (nome, telefone, regiao, equipamento, categorias, status_cadastro, status_disponibilidade, lat, lng, rating_avg, rating_count, last_assigned_at)
SELECT v.nome, v.tel, v.regiao, v.equip, (SELECT array_agg(id) FROM public.service_categories WHERE slug = ANY(v.cats)), 'aprovado', v.disp::public.mechanic_availability, v.lat, v.lng, v.rating, v.cnt, now() - v.ago
FROM (VALUES
 ('Demo: Carlos Souza','5511900000001','Zona Norte','Moto com booster 12V', ARRAY['socorro-bateria','acessorios','pane-seca'], 'online', -23.4745, -46.6037, 4.9, 37, interval '3 hours'),
 ('Demo: Rafael Lima','5511900000002','Zona Leste','Utilitário com carregador', ARRAY['socorro-bateria','acessorios'], 'online', -23.5410, -46.4730, 4.7, 21, interval '1 hours'),
 ('Demo: Marcos Pereira','5511900000003','Centro','Oficina móvel', ARRAY['socorro-bateria','oficina'], 'offline', -23.5505, -46.6333, 4.8, 15, interval '1 day')
) AS v(nome, tel, regiao, equip, cats, disp, lat, lng, rating, cnt, ago);

-- SEED: DEMO ORDERS
DO $$
DECLARE
  carga uuid; bat60 uuid; terminal uuid; palheta uuid;
  m1 uuid; m2 uuid;
  o1 uuid; o2 uuid; o3 uuid; o4 uuid;
BEGIN
  SELECT id INTO carga FROM public.services WHERE nome = 'Carga de bateria no local';
  SELECT id INTO bat60 FROM public.services WHERE nome = 'Bateria Moura 60 amperes';
  SELECT id INTO terminal FROM public.services WHERE nome = 'Terminal de bateria';
  SELECT id INTO palheta FROM public.services WHERE nome = 'Palheta limpador dianteiro';
  SELECT id INTO m1 FROM public.mechanics WHERE nome = 'Demo: Carlos Souza';
  SELECT id INTO m2 FROM public.mechanics WHERE nome = 'Demo: Rafael Lima';

  INSERT INTO public.orders (public_token, customer_nome, customer_telefone, veiculo, descricao_problema, endereco, urgencia, status, mechanic_id, forma_pagamento, status_pagamento, subtotal, total, aceito_em, concluido_em, created_at)
  VALUES ('demo0000000000000000000000000000000000000000concl', 'Cliente Demo Ana', '5511911110001', '{"marca":"Fiat","modelo":"Uno","placa":"ABC1D23"}', 'Carro não liga, bateria fraca.', 'Av. Exemplo, 100 - Vila Albertina, São Paulo - SP', 'imediato', 'concluido', m1, 'pix', 'pago', 150.00, 150.00, now() - interval '2 days', now() - interval '2 days' + interval '50 minutes', now() - interval '2 days')
  RETURNING id INTO o1;
  INSERT INTO public.order_items (order_id, service_id, descricao, detalhe, quantidade, valor_unitario, tipo) VALUES
   (o1, carga, 'Carga de bateria no local', 'Carga realizada no local, veículo ligou normalmente.', 1, 70.00, 'catalogo'),
   (o1, NULL, 'Locomoção', 'Deslocamento até o cliente', 1, 80.00, 'locomocao');
  INSERT INTO public.reviews (order_id, mechanic_id, nota, comentario) VALUES (o1, m1, 5, 'Chegou rápido e resolveu.');
  -- keep demo rating values as seeded
  UPDATE public.mechanics SET rating_avg = 4.9, rating_count = 37 WHERE id = m1;

  INSERT INTO public.orders (public_token, customer_nome, customer_telefone, veiculo, descricao_problema, endereco, urgencia, status, mechanic_id, forma_pagamento, status_pagamento, subtotal, total, aceito_em, created_at)
  VALUES ('demo0000000000000000000000000000000000000000camin', 'Cliente Demo Bruno', '5511911110002', '{"marca":"VW","modelo":"Gol","placa":"DEF4G56"}', 'Bateria arriou no estacionamento.', 'Rua Exemplo, 200 - Tatuapé, São Paulo - SP', 'imediato', 'a_caminho', m2, 'cartao_local', 'pendente', 665.00, 665.00, now() - interval '10 minutes', now() - interval '15 minutes')
  RETURNING id INTO o2;
  INSERT INTO public.order_items (order_id, service_id, descricao, detalhe, quantidade, valor_unitario, tipo) VALUES
   (o2, bat60, 'Bateria Moura 60 amperes', 'Troca de bateria no local', 1, 560.00, 'catalogo'),
   (o2, terminal, 'Terminal de bateria', NULL, 1, 25.00, 'catalogo'),
   (o2, NULL, 'Locomoção', 'Deslocamento até o cliente', 1, 80.00, 'locomocao');

  INSERT INTO public.orders (public_token, customer_nome, customer_telefone, veiculo, descricao_problema, endereco, urgencia, status, forma_pagamento, status_pagamento, subtotal, total, created_at)
  VALUES ('demo0000000000000000000000000000000000000000procu', 'Cliente Demo Carla', '5511911110003', '{"marca":"Chevrolet","modelo":"Onix","placa":"GHI7J89"}', 'Luz de bateria acesa e carro morreu.', 'Rua Exemplo, 300 - Santana, São Paulo - SP', 'imediato', 'fila_admin', 'dinheiro_local', 'pendente', 150.00, 150.00, now() - interval '5 minutes')
  RETURNING id INTO o3;
  INSERT INTO public.order_items (order_id, service_id, descricao, quantidade, valor_unitario, tipo) VALUES
   (o3, carga, 'Carga de bateria no local', 1, 70.00, 'catalogo'),
   (o3, NULL, 'Locomoção', 1, 80.00, 'locomocao');

  INSERT INTO public.orders (public_token, customer_nome, customer_telefone, veiculo, descricao_problema, endereco, urgencia, agendado_para, status, forma_pagamento, status_pagamento, subtotal, total, created_at)
  VALUES ('demo0000000000000000000000000000000000000000agend', 'Cliente Demo Diego', '5511911110004', '{"marca":"Toyota","modelo":"Corolla","placa":"JKL0M12"}', 'Trocar palheta antes da viagem.', 'Rua Exemplo, 400 - Casa Verde, São Paulo - SP', 'agendado', now() + interval '1 day', 'solicitado', 'pix', 'pendente', 135.00, 135.00, now() - interval '1 hour')
  RETURNING id INTO o4;
  INSERT INTO public.order_items (order_id, service_id, descricao, quantidade, valor_unitario, tipo) VALUES
   (o4, palheta, 'Palheta limpador dianteiro', 1, 55.00, 'catalogo'),
   (o4, NULL, 'Locomoção', 1, 80.00, 'locomocao');

  INSERT INTO public.technical_visits (customer_nome, customer_telefone, veiculo, sintomas, descricao, inicio, frequencia, ja_foi_outro_mecanico, pode_rodar, local_visita, endereco, janelas, status)
  VALUES
   ('Cliente Demo Eduardo', '5511911110005', '{"tipo":"carro","marca":"Honda","modelo":"Civic","ano":"2015","cor":"Prata","placa":"MNO3P45","combustivel":"flex","cambio":"automatico","km":"120000"}', ARRAY['luz_painel','perda_potencia'], 'Luz da injeção acendeu e o carro perde força na subida.', 'Há 1 semana', 'Sempre', false, 'com_cuidado', 'oficina', NULL, '[{"data":"2026-11-20","hora":"09:00"}]', 'em_triagem'),
   ('Cliente Demo Fernanda', '5511911110006', '{"tipo":"carro","marca":"Renault","modelo":"Sandero","ano":"2018","cor":"Branco","placa":"QRS6T78","combustivel":"flex","cambio":"manual","km":"85000"}', ARRAY['barulho','freio'], 'Barulho metálico ao frear nas rodas dianteiras.', 'Há 3 dias', 'Ao frear', false, 'com_cuidado', 'cliente', 'Rua Exemplo, 500 - Mandaqui, São Paulo - SP', '[{"data":"2026-11-21","hora":"14:00"}]', 'agendada');
END $$;
