ALTER TABLE public.orders
  ADD COLUMN modalidade text NOT NULL DEFAULT 'entrega';

ALTER TABLE public.orders
  ADD CONSTRAINT orders_modalidade_valid CHECK (modalidade IN ('entrega', 'retirada'));

COMMENT ON COLUMN public.orders.modalidade IS 'Forma de atendimento: entrega/deslocamento ou retirada na oficina.';

CREATE POLICY "Admins manage catalog images"
ON storage.objects
FOR ALL
TO authenticated
USING (bucket_id = 'catalogo' AND public.has_role((select auth.uid()), 'admin'))
WITH CHECK (bucket_id = 'catalogo' AND public.has_role((select auth.uid()), 'admin'));

CREATE OR REPLACE FUNCTION public.admin_set_mechanic_admin(_mechanic_id uuid, _is_admin boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user uuid;
  target_email text;
  target_status public.mechanic_reg_status;
  protected_admins jsonb;
BEGIN
  IF NOT public.has_role((select auth.uid()), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT user_id, lower(coalesce(email, '')), status_cadastro
  INTO target_user, target_email, target_status
  FROM public.mechanics
  WHERE id = _mechanic_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'mecanico nao encontrado';
  END IF;
  IF target_user IS NULL THEN
    RAISE EXCEPTION 'mecanico ainda nao entrou na conta';
  END IF;

  SELECT valor INTO protected_admins FROM public.app_settings WHERE chave = 'admin_emails';
  IF NOT _is_admin AND protected_admins IS NOT NULL AND jsonb_typeof(protected_admins) = 'array'
     AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(protected_admins) e WHERE lower(e) = target_email) THEN
    RAISE EXCEPTION 'administrador principal protegido';
  END IF;
  IF NOT _is_admin AND target_user = (select auth.uid()) THEN
    RAISE EXCEPTION 'voce nao pode remover seu proprio acesso';
  END IF;

  IF _is_admin THEN
    IF target_status <> 'aprovado' THEN
      RAISE EXCEPTION 'mecanico precisa estar aprovado';
    END IF;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (target_user, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles
    WHERE user_id = target_user AND role = 'admin';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_mechanic_admin(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_mechanic_admin(uuid, boolean) TO authenticated, service_role;