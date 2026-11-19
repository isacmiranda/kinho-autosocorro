import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const createVisitSchema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome").max(80),
  telefone: z.string().trim().min(10, "Informe seu WhatsApp").max(20),
  marca: z.string().trim().min(1, "Informe a marca").max(40),
  modelo: z.string().trim().min(1, "Informe o modelo").max(60),
  ano: z.string().trim().max(4).optional().default(""),
  placa: z.string().trim().max(10).optional().default(""),
  sintomas: z.array(z.string().max(60)).max(12).default([]),
  descricao: z.string().trim().min(10, "Descreva o problema (mín. 10 letras)").max(1500),
  pode_rodar: z.enum(["sim", "nao", "nao_sei"]),
  endereco: z.string().trim().min(5, "Informe o endereço").max(200),
  janela: z.string().trim().min(3, "Escolha um horário").max(80),
  consentimento: z.literal(true, { message: "Aceite a política de privacidade" }),
});

export const createVisitFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createVisitSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { toE164BR } = await import("@/lib/format");
    const telefone = toE164BR(data.telefone);
    const since = new Date(Date.now() - 30 * 60_000).toISOString();
    const { count } = await supabaseAdmin.from("technical_visits").select("id", { count: "exact", head: true })
      .eq("customer_telefone", telefone).gte("created_at", since);
    if ((count ?? 0) >= 2) throw new Error("Você já pediu uma visita agora há pouco. Aguarde nosso contato.");
    const { data: row, error } = await supabaseAdmin.from("technical_visits").insert({
      customer_nome: data.nome, customer_telefone: telefone,
      veiculo: { marca: data.marca, modelo: data.modelo, ano: data.ano, placa: data.placa.toUpperCase() },
      sintomas: data.sintomas, descricao: data.descricao, pode_rodar: data.pode_rodar,
      endereco: data.endereco, janelas: [data.janela],
    }).select("id, protocolo, public_token").single();
    if (error || !row) throw new Error("Não foi possível registrar a visita");
    await supabaseAdmin.from("consents").insert({ visit_id: row.id, titular: telefone, finalidade: "atendimento", versao_texto: "2026-11-v1", aceito: true });
    return { protocolo: row.protocolo, token: row.public_token };
  });

const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) });

export interface PublicVisit {
  protocolo: string; status: string; customer_nome: string; veiculo: Record<string, string>;
  descricao: string; sintomas: string[]; endereco: string | null; janelas: string[];
  laudo: string | null; orcamento: { descricao: string; valor: number }[]; orcamento_total: number | null;
  mecanico: string | null; created_at: string;
}

export const getVisitFn = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => tokenSchema.parse(input))
  .handler(async ({ data }): Promise<PublicVisit | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: v } = await supabaseAdmin.from("technical_visits")
      .select("protocolo, status, customer_nome, veiculo, descricao, sintomas, endereco, janelas, laudo, orcamento, orcamento_total, created_at, token_expires_at, mechanics(nome)")
      .eq("public_token", data.token).maybeSingle();
    if (!v || new Date(v.token_expires_at) < new Date()) return null;
    return {
      protocolo: v.protocolo, status: v.status, customer_nome: v.customer_nome,
      veiculo: (v.veiculo ?? {}) as Record<string, string>, descricao: v.descricao, sintomas: v.sintomas,
      endereco: v.endereco, janelas: (v.janelas ?? []) as string[], laudo: v.laudo,
      orcamento: (v.orcamento ?? []) as { descricao: string; valor: number }[],
      orcamento_total: v.orcamento_total, mecanico: (v.mechanics as { nome: string } | null)?.nome ?? null,
      created_at: v.created_at,
    };
  });

export const respondQuoteFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => tokenSchema.extend({ aprovar: z.boolean() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: v } = await supabaseAdmin.from("technical_visits").select("id, status").eq("public_token", data.token).maybeSingle();
    if (!v || v.status !== "orcamento_enviado") throw new Error("Este orçamento não está aguardando resposta.");
    await supabaseAdmin.from("technical_visits").update({ status: data.aprovar ? "aprovado" : "recusado", resposta_cliente_em: new Date().toISOString() }).eq("id", v.id);
    return { ok: true };
  });
