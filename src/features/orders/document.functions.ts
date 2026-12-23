import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canAccessStaffOrder } from "./staff-access";
import { signatureSchema } from "./document-schema";

export const getOrderDocument = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase.from("orders").select("id, numero, customer_nome, customer_telefone, veiculo, endereco, descricao_problema, status, forma_pagamento, status_pagamento, total, desconto, modalidade, created_at, agendado_para, mechanic_id").eq("id", data.orderId).single();
    if (error || !order) throw new Error("Chamado não encontrado");
    const [{ data: admin }, { data: mechanic }] = await Promise.all([
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }), context.supabase.rpc("current_mechanic_id"),
    ]);
    if (!canAccessStaffOrder(admin, mechanic, order.mechanic_id)) throw new Error("Acesso não autorizado");
    const [items, signatures, staff] = await Promise.all([
      context.supabase.from("order_items").select("descricao, detalhe, quantidade, valor_unitario").eq("order_id", order.id).order("created_at").order("id"),
      context.supabase.from("order_signatures").select("customer_strokes, mechanic_strokes, signed_at").eq("order_id", order.id).maybeSingle(),
      order.mechanic_id ? context.supabase.from("mechanics").select("nome").eq("id", order.mechanic_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    if (items.error || signatures.error || staff.error) throw new Error("Não foi possível carregar a OS completa");
    return { order, items: items.data ?? [], signatures: signatures.data, mechanicName: staff.data?.nome ?? "Não atribuído" };
  });

export const saveOrderSignatures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => signatureSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: order } = await context.supabase.from("orders").select("mechanic_id").eq("id", data.orderId).single();
    const [{ data: admin }, { data: mechanic }] = await Promise.all([
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }), context.supabase.rpc("current_mechanic_id"),
    ]);
    if (!order || !canAccessStaffOrder(admin, mechanic, order.mechanic_id)) throw new Error("Acesso não autorizado");
    const { error } = await context.supabase.from("order_signatures").upsert({ order_id: data.orderId,
      customer_strokes: data.customer, mechanic_strokes: data.mechanic, signed_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar as assinaturas");
    return { saved: true };
  });
