import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const dataRequestSchema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome").max(80),
  contato: z.string().trim().min(8, "Informe WhatsApp ou e-mail").max(120),
  tipo: z.enum(["confirmacao", "acesso", "correcao", "anonimizacao", "exclusao", "portabilidade", "revogacao"]),
  detalhes: z.string().trim().max(1000).optional().default(""),
});

export const createDataRequestFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => dataRequestSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const { count } = await supabaseAdmin
      .from("data_requests")
      .select("id", { count: "exact", head: true })
      .eq("titular_contato", data.contato)
      .gte("created_at", since);
    if ((count ?? 0) >= 3) throw new Error("Você já enviou solicitações recentes. Aguarde o retorno.");
    const { data: row, error } = await supabaseAdmin
      .from("data_requests")
      .insert({ titular_nome: data.nome, titular_contato: data.contato, tipo: data.tipo, detalhes: data.detalhes || null })
      .select("protocolo, prazo")
      .single();
    if (error || !row) throw new Error("Não foi possível registrar a solicitação");
    return row;
  });
