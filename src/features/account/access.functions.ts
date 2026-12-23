import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mechanicAccessSchema } from "./access-schema";

export const createMechanicAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => mechanicAccessSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || isAdmin !== true) throw new Error("Acesso exclusivo de administradores");
    const { data: mechanic, error } = await context.supabase.from("mechanics").select("id, user_id, email, nome, telefone, status_cadastro").eq("id", data.mechanicId).single();
    if (error || !mechanic?.email || mechanic.status_cadastro !== "aprovado") throw new Error("Informe um e-mail e aprove o cadastro primeiro");
    if (mechanic.user_id) throw new Error("Esta conta já está vinculada. O mecânico deve usar Esqueci a senha.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: mechanic.email, password: data.password, email_confirm: false,
      user_metadata: { nome: mechanic.nome, telefone: mechanic.telefone },
    });
    if (createError || !created.user) throw new Error("Não foi possível criar o acesso. Se esse e-mail já tem conta, use Esqueci a senha ou entre com Google.");
    const { error: sendError } = await supabaseAdmin.auth.resend({ type: "signup", email: mechanic.email,
      options: { emailRedirectTo: "https://kinho-autosocorro.lovable.app/conta" } });
    return { confirmationSent: !sendError };
  });
