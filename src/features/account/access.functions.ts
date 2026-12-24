import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mechanicAccessSchema, registerMechanicSchema } from "./access-schema";

export const createMechanicAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => mechanicAccessSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || isAdmin !== true) throw new Error("Acesso exclusivo de administradores");
    const { provisionMechanicAccess } = await import("./access.server");
    return provisionMechanicAccess(context.supabase, data);
  });

export const registerMechanicWithAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => registerMechanicSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || isAdmin !== true) throw new Error("Somente administradores podem cadastrar acessos");
    const { data: existing, error: existingError } = await context.supabase.from("mechanics").select("id").ilike("email", data.email).maybeSingle();
    if (existingError || existing) throw new Error("E-mail já cadastrado. Use as opções no cadastro existente.");
    const { data: mechanicId, error } = await context.supabase.rpc("admin_create_mechanic", { _nome: data.nome, _telefone: data.telefone, _email: data.email, _regiao: data.regiao, _equipamento: data.equipamento });
    if (error || !mechanicId) throw new Error("Não foi possível cadastrar o mecânico");
    const { provisionMechanicAccess } = await import("./access.server");
    try { return await provisionMechanicAccess(context.supabase, { mechanicId, password: data.password, role: data.role }); }
    catch (e) { throw new Error(`Cadastro salvo. ${e instanceof Error ? e.message : "O acesso não foi concluído."}`); }
  });
