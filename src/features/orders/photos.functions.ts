import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canAccessStaffOrder } from "./staff-access";

export const getStaffOrderPhotos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: order } = await context.supabase.from("orders").select("fotos, mechanic_id").eq("id", data.orderId).maybeSingle();
    if (!order) throw new Error("Chamado não encontrado");
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: mechanic } = await context.supabase.rpc("current_mechanic_id");
    if (!canAccessStaffOrder(admin, mechanic, order.mechanic_id)) throw new Error("Acesso não autorizado");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: photos, error } = await supabaseAdmin.storage.from("pedidos").createSignedUrls(order.fotos, 900);
    if (error) throw new Error("Não foi possível abrir as fotos");
    return (photos ?? []).flatMap((p) => p.signedUrl ? [p.signedUrl] : []);
  });