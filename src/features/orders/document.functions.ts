import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canAccessStaffOrder } from "./staff-access";
import { documentSnapshotSchema, signatureSchema, strokeSchema } from "./document-schema";

export const getOrderDocument = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase.from("orders").select("mechanic_id").eq("id", data.orderId).single();
    const [{ data: admin }, { data: mechanic }] = await Promise.all([
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }), context.supabase.rpc("current_mechanic_id"),
    ]);
    if (error || !order || !canAccessStaffOrder(admin, mechanic, order.mechanic_id)) throw new Error("Acesso não autorizado");
    const [snapshot, versions] = await Promise.all([
      context.supabase.rpc("os_snapshot", { _order_id: data.orderId }),
      context.supabase.from("order_document_versions").select("id, version, snapshot, customer_strokes, mechanic_strokes, signed_at").eq("order_id", data.orderId).order("version", { ascending: false }),
    ]);
    if (snapshot.error || versions.error) throw new Error("Não foi possível carregar a OS completa");
    return { current: documentSnapshotSchema.parse(snapshot.data), versions: (versions.data ?? []).map((v) => ({ id: v.id, version: v.version, snapshot: documentSnapshotSchema.parse(v.snapshot), customer: strokeSchema.min(1).parse(v.customer_strokes), mechanic: strokeSchema.min(1).parse(v.mechanic_strokes), signedAt: v.signed_at })) };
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
    const { data: saved, error } = await context.supabase.from("order_document_versions").insert({ order_id: data.orderId, snapshot: data.snapshot, customer_strokes: data.customer, mechanic_strokes: data.mechanic, version: 0, signed_by: context.userId }).select("id, version").single();
    if (error || !saved) throw new Error(error?.message ?? "Não foi possível gravar a OS");
    return saved;
  });
