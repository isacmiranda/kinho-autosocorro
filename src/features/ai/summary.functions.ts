import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AiResumo } from "./types";

export const summarizeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string }) => {
    if (typeof d?.orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(d.orderId)) throw new Error("Pedido inválido");
    return d;
  })
  .handler(async ({ data, context }): Promise<{ resumo: AiResumo | null; error: string | null }> => {
    // RLS: only admins and the mechanic linked to the order can read it.
    const { data: o } = await context.supabase.from("orders").select("id, descricao_problema, veiculo, ai_resumo").eq("id", data.orderId).maybeSingle();
    if (!o) return { resumo: null, error: "Chamado não encontrado" };
    if (o.ai_resumo) return { resumo: o.ai_resumo as unknown as AiResumo, error: null };
    if (!o.descricao_problema || o.descricao_problema.trim().length < 5) return { resumo: null, error: "O cliente não descreveu o problema" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: items } = await supabaseAdmin.from("order_items").select("descricao").eq("order_id", o.id);
    const v = (o.veiculo ?? {}) as Record<string, string>;
    const { summarizeProblem, AiError } = await import("./summary.server");
    try {
      const resumo = await summarizeProblem({
        problema: o.descricao_problema.slice(0, 1500),
        veiculo: [v["marca"], v["modelo"], v["ano"]].filter(Boolean).join(" "),
        servicos: (items ?? []).map((i) => i.descricao).join(", "),
      });
      await supabaseAdmin.from("orders").update({ ai_resumo: resumo as never }).eq("id", o.id);
      return { resumo, error: null };
    } catch (e) {
      return { resumo: null, error: e instanceof AiError ? e.message : "A IA está indisponível agora" };
    }
  });
