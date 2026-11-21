CREATE UNIQUE INDEX IF NOT EXISTS mechanics_email_unique ON public.mechanics (lower(email)) WHERE email IS NOT NULL;

CREATE OR REPLACE FUNCTION public.claim_my_mechanic()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid uuid := auth.uid();
  em text;
  mid uuid;
  st public.mechanic_reg_status;
BEGIN
  IF uid IS NULL THEN RETURN NULL; END IF;
  SELECT id INTO mid FROM public.mechanics WHERE user_id = uid LIMIT 1;
  IF mid IS NOT NULL THEN RETURN mid; END IF;
  SELECT lower(email) INTO em FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL;
  IF em IS NULL THEN RETURN NULL; END IF;
  UPDATE public.mechanics SET user_id = uid
  WHERE id = (SELECT id FROM public.mechanics WHERE user_id IS NULL AND lower(email) = em ORDER BY created_at LIMIT 1)
  RETURNING id, status_cadastro INTO mid, st;
  IF mid IS NOT NULL AND st = 'aprovado' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'mecanico') ON CONFLICT DO NOTHING;
  END IF;
  RETURN mid;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_create_mechanic(
  _nome text, _telefone text, _email text, _regiao text DEFAULT NULL, _equipamento text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  em text := lower(trim(coalesce(_email, '')));
  tel text := nullif(regexp_replace(coalesce(_telefone, ''), '\D', '', 'g'), '');
  mid uuid;
  uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF length(trim(coalesce(_nome, ''))) < 2 THEN RAISE EXCEPTION 'nome obrigatorio'; END IF;
  IF em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'email invalido'; END IF;

  SELECT id, user_id INTO mid, uid FROM public.mechanics WHERE lower(email) = em LIMIT 1;
  IF mid IS NULL THEN
    INSERT INTO public.mechanics (nome, telefone, email, regiao, equipamento, status_cadastro)
    VALUES (trim(_nome), tel, em, nullif(trim(coalesce(_regiao, '')), ''), nullif(trim(coalesce(_equipamento, '')), ''), 'aprovado')
    RETURNING id INTO mid;
  ELSE
    UPDATE public.mechanics SET
      nome = trim(_nome),
      telefone = coalesce(tel, telefone),
      regiao = coalesce(nullif(trim(coalesce(_regiao, '')), ''), regiao),
      equipamento = coalesce(nullif(trim(coalesce(_equipamento, '')), ''), equipamento),
      status_cadastro = 'aprovado'
    WHERE id = mid;
  END IF;

  IF uid IS NULL THEN
    SELECT id INTO uid FROM auth.users WHERE lower(email) = em AND email_confirmed_at IS NOT NULL LIMIT 1;
    IF uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.mechanics WHERE user_id = uid) THEN
      UPDATE public.mechanics SET user_id = uid WHERE id = mid;
    ELSE
      uid := (SELECT user_id FROM public.mechanics WHERE id = mid);
    END IF;
  END IF;
  IF uid IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'mecanico') ON CONFLICT DO NOTHING;
  END IF;
  RETURN mid;
END; $$;

REVOKE ALL ON FUNCTION public.claim_my_mechanic() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_create_mechanic(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_my_mechanic() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_mechanic(text, text, text, text, text) TO authenticated;