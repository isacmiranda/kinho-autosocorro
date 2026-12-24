import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { z } from "zod";
import type { mechanicAccessSchema } from "./access-schema";

// Call only after checking the caller's administrator role with their own client.
export async function provisionMechanicAccess(client: SupabaseClient<Database>, data: z.infer<typeof mechanicAccessSchema>) {
  const { data: mechanic, error } = await client.from("mechanics").select("id, user_id, email, nome, telefone, status_cadastro").eq("id", data.mechanicId).single();
  if (error || !mechanic?.email || mechanic.status_cadastro !== "aprovado") throw new Error("Informe um e-mail e aprove o cadastro primeiro");
  if (mechanic.user_id) throw new Error("Esta conta já está vinculada. Use Esqueci a senha; nenhuma senha existente será substituída.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: mechanic.email, password: data.password, email_confirm: false,
    user_metadata: { nome: mechanic.nome, telefone: mechanic.telefone },
  });
  if (createError || !created.user) throw new Error("Não foi possível criar o acesso. Se o e-mail já tem conta, entre com Google ou use Esqueci a senha. Nenhuma senha existente foi alterada.");
  const { error: linkError } = await client.from("mechanics").update({ user_id: created.user.id }).eq("id", mechanic.id).is("user_id", null).select("id").single();
  if (linkError) throw new Error("A conta foi criada, mas não foi vinculada. Confira o cadastro antes de tentar novamente.");
  const { error: mechanicRoleError } = await client.from("user_roles").upsert({ user_id: created.user.id, role: "mecanico" }, { onConflict: "user_id,role" });
  if (mechanicRoleError) throw new Error("Conta vinculada, mas o perfil de mecânico não foi liberado. Confira o cadastro.");
  if (data.role === "admin") {
    const { error: roleError } = await client.rpc("admin_set_mechanic_admin", { _mechanic_id: mechanic.id, _is_admin: true });
    if (roleError) throw new Error("Acesso de mecânico criado, mas a promoção não foi concluída. Use Tornar admin no cadastro.");
  }
  const { error: sendError } = await supabaseAdmin.auth.resend({ type: "signup", email: mechanic.email, options: { emailRedirectTo: "https://kinho-autosocorro.lovable.app/conta" } });
  return { confirmationSent: !sendError };
}
