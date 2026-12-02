import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AiResumo } from "./types";
import { z } from "zod";
import { canAccessStaffOrder } from "@/features/orders/staff-access";

export const summarizeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ resumo: AiResumo | null; error: string | null }> => {
    // RLS: only admins and the mechanic linked to the order can read it.
    const { data: o } = await context.supabase.from("orders").select("id, descricao_problema, veiculo, ai_resumo, fotos, mechanic_id").eq("id", data.orderId).maybeSingle();
    if (!o) return { resumo: null, error: "Chamado não encontrado" };
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: mechanic } = await context.supabase.rpc("current_mechanic_id");
    if (!canAccessStaffOrder(admin, mechanic, o.mechanic_id)) return { resumo: null, error: "Acesso não autorizado" };
    if (o.ai_resumo) return { resumo: o.ai_resumo as unknown as AiResumo, error: null };
    if ((!o.descricao_problema || o.descricao_problema.trim().length < 5) && !o.fotos.length) return { resumo: null, error: "O cliente não descreveu o problema nem enviou fotos" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: items } = await context.supabase.from("order_items").select("descricao").eq("order_id", o.id);
    const v = (o.veiculo ?? {}) as Record<string, string>;
    const { summarizeProblem, AiError } = await import("./summary.server");
    try {
      const imagens: string[] = [];
      for (const path of o.fotos.slice(0, 3)) {
        const { data: blob, error } = await supabaseAdmin.storage.from("pedidos").download(path);
        if (error || !blob) return { resumo: null, error: "Uma foto não pôde ser carregada. Tente novamente." };
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (bytes.length > 8 * 1024 * 1024) return { resumo: null, error: "Uma foto é muito grande para análise." };
        imagens.push(`data:image/jpeg;base64,${Buffer.from(bytes).toString("base64")}`);
      }
      const resumo = await summarizeProblem({
        problema: o.descricao_problema?.slice(0, 1500) ?? "Sem descrição; avaliar apenas as evidências das fotos.",
        veiculo: [v["marca"], v["modelo"], v["ano"]].filter(Boolean).join(" "),
        servicos: (items ?? []).map((i) => i.descricao).join(", "),
        imagens,
      });
      const { error } = await supabaseAdmin.from("orders").update({ ai_resumo: { ...resumo } }).eq("id", o.id);
      if (error) return { resumo: null, error: "Não foi possível salvar o resumo." };
      return { resumo, error: null };
    } catch (e) {
      return { resumo: null, error: e instanceof AiError ? e.message : "A IA está indisponível agora" };
    }
  });
