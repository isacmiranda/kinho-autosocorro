import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { toE164BR } from "@/lib/format";
import type { CreateOrderInput } from "./schemas";
import type { PublicOrder } from "./types";

const CONSENT_VERSION = "2026-11-v1";
const ACTIVE_STATUSES = ["aceito", "a_caminho", "no_local", "em_atendimento"];

async function readSetting<T>(chave: string, fallback: T): Promise<T> {
  const { data } = await supabaseAdmin.from("app_settings").select("valor").eq("chave", chave).maybeSingle();
  return (data?.valor as T) ?? fallback;
}

export async function createOrder(input: CreateOrderInput & { consentimentos: { politica: true; localizacao: boolean; ofertas: boolean } }, ipHash: string | null) {
  const telefone = toE164BR(input.telefone);

  // Rate limit: max 3 orders per phone in 15 min, 10 per IP-hash-less window via consents table.
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { count } = await supabaseAdmin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_telefone", telefone)
    .gte("created_at", since);
  if ((count ?? 0) >= 3) throw new Error("Muitos pedidos em sequência. Aguarde alguns minutos ou chame no WhatsApp.");
  if (ipHash) {
    const { count: ipCount } = await supabaseAdmin
      .from("consents")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .eq("finalidade", "atendimento")
      .gte("created_at", since);
    if ((ipCount ?? 0) >= 6) throw new Error("Muitos pedidos deste dispositivo. Aguarde alguns minutos.");
  }

  const ids = input.itens.map((i) => i.service_id);
  const { data: services, error: sErr } = await supabaseAdmin
    .from("services")
    .select("id, nome, preco_base, permite_instalacao, ativo, service_categories(atendimento_externo, ativo)")
    .in("id", ids);
  if (sErr) throw new Error("Não foi possível validar os itens");

  const locomocao = Number(await readSetting<number>("locomocao_padrao", 80));
  const instalacaoPadrao = Number(await readSetting<number>("instalacao_padrao", 0));

  const lines: { service_id: string | null; descricao: string; detalhe: string | null; quantidade: number; valor_unitario: number; tipo: "catalogo" | "locomocao" | "instalacao" }[] = [];
  for (const item of input.itens) {
    const s = services?.find((x) => x.id === item.service_id);
    if (!s || !s.ativo || s.preco_base === null) throw new Error("Um dos itens não está disponível para pedido direto");
    const cat = s.service_categories as unknown as { atendimento_externo: boolean; ativo: boolean } | null;
    if (!cat?.ativo) throw new Error("Categoria indisponível");
    if (input.modalidade === "entrega" && !cat.atendimento_externo) throw new Error("Este item está disponível somente para retirada na oficina");
    lines.push({ service_id: s.id, descricao: s.nome, detalhe: null, quantidade: item.quantidade, valor_unitario: Number(s.preco_base), tipo: "catalogo" });
    if (item.instalacao && s.permite_instalacao) {
      lines.push({ service_id: null, descricao: `Instalação: ${s.nome}`, detalhe: input.modalidade === "retirada" ? "Instalação na oficina" : "Instalação no local", quantidade: 1, valor_unitario: instalacaoPadrao, tipo: "instalacao" });
    }
  }
  if (input.modalidade === "entrega" && locomocao > 0) {
    lines.push({ service_id: null, descricao: "Taxa de entrega e deslocamento", detalhe: "Deslocamento até o cliente", quantidade: 1, valor_unitario: locomocao, tipo: "locomocao" });
  }
  const subtotal = Math.round(lines.reduce((a, l) => a + l.quantidade * l.valor_unitario, 0) * 100) / 100;

  const useLocation = input.consentimentos.localizacao;
  const workshopAddress = await readSetting<string>("endereco", "");
  if (input.modalidade === "retirada" && workshopAddress.trim().length < 5) throw new Error("O endereço da oficina ainda não foi configurado");
  const { data: order, error: oErr } = await supabaseAdmin
    .from("orders")
    .insert({
      customer_nome: input.nome,
      customer_telefone: telefone,
      veiculo: input.veiculo,
      descricao_problema: input.descricao_problema || null,
      endereco: input.modalidade === "retirada" ? workshopAddress : input.endereco,
      cep: input.modalidade === "retirada" ? null : input.cep || null,
      referencia: input.modalidade === "retirada" ? "Retirada na oficina" : input.referencia || null,
      lat: input.modalidade === "entrega" && useLocation ? (input.lat ?? null) : null,
      lng: input.modalidade === "entrega" && useLocation ? (input.lng ?? null) : null,
      fotos: input.fotos ?? [],
      urgencia: input.urgencia,
      modalidade: input.modalidade,
      agendado_para: input.urgencia === "agendado" ? input.agendado_para : null,
      forma_pagamento: input.forma_pagamento,
      troco_para: input.forma_pagamento === "dinheiro_local" ? (input.troco_para ?? null) : null,
      subtotal,
      total: subtotal,
    })
    .select("id, numero, public_token")
    .single();
  if (oErr || !order) {
    console.error("createOrder insert", oErr);
    throw new Error("Não foi possível registrar o pedido");
  }

  await supabaseAdmin.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));
  await supabaseAdmin.from("consents").insert([
    { order_id: order.id, titular: telefone, finalidade: "atendimento", versao_texto: CONSENT_VERSION, aceito: true, ip_hash: ipHash },
    { order_id: order.id, titular: telefone, finalidade: "localizacao_precisa", versao_texto: CONSENT_VERSION, aceito: input.consentimentos.localizacao, ip_hash: ipHash },
    { order_id: order.id, titular: telefone, finalidade: "ofertas_whatsapp_email", versao_texto: CONSENT_VERSION, aceito: input.consentimentos.ofertas, ip_hash: ipHash },
  ]);

  if (input.urgencia === "imediato") {
    const { error: dErr } = await supabaseAdmin.rpc("process_order_dispatch", { _order_id: order.id });
    if (dErr) console.error("dispatch", dErr);
  }

  return { token: order.public_token, numero: order.numero };
}

async function findOrderByToken(token: string) {
  const { data } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("public_token", token)
    .gt("token_expires_at", new Date().toISOString())
    .maybeSingle();
  return data;
}

export async function getOrderByToken(token: string): Promise<PublicOrder | null> {
  let o = await findOrderByToken(token);
  if (!o) return null;

  if (o.urgencia === "imediato" && (o.status === "solicitado" || o.status === "procurando")) {
    await supabaseAdmin.rpc("process_order_dispatch", { _order_id: o.id });
    o = (await findOrderByToken(token)) ?? o;
  }

  const [{ data: items }, { data: events }, { data: review }] = await Promise.all([
    supabaseAdmin.from("order_items").select("id, descricao, detalhe, quantidade, valor_unitario, tipo, created_at").eq("order_id", o.id).order("created_at"),
    supabaseAdmin.from("order_events").select("status_para, created_at").eq("order_id", o.id).not("status_para", "is", null).order("created_at"),
    supabaseAdmin.from("reviews").select("nota, comentario").eq("order_id", o.id).maybeSingle(),
  ]);

  let mechanic: PublicOrder["mechanic"] = null;
  if (o.mechanic_id) {
    const { data: m } = await supabaseAdmin.from("mechanics").select("nome, foto_url, rating_avg, rating_count, telefone").eq("id", o.mechanic_id).maybeSingle();
    if (m) {
      mechanic = {
        nome: m.nome,
        foto_url: m.foto_url,
        rating_avg: Number(m.rating_avg),
        rating_count: m.rating_count,
        telefone: ACTIVE_STATUSES.includes(o.status) ? m.telefone : null,
      };
    }
  }

  return {
    id: o.id,
    numero: o.numero,
    status: o.status,
    urgencia: o.urgencia,
    modalidade: o.modalidade as PublicOrder["modalidade"],
    agendado_para: o.agendado_para,
    customer_nome: o.customer_nome,
    veiculo: (o.veiculo ?? {}) as PublicOrder["veiculo"],
    descricao_problema: o.descricao_problema,
    fotos_urls: o.fotos.length ? (await supabaseAdmin.storage.from("pedidos").createSignedUrls(o.fotos, 900)).data?.flatMap((p) => p.signedUrl ? [p.signedUrl] : []) ?? [] : [],
    endereco: o.endereco,
    forma_pagamento: o.forma_pagamento,
    status_pagamento: o.status_pagamento,
    troco_para: o.troco_para === null ? null : Number(o.troco_para),
    tem_comprovante: !!o.comprovante_path,
    subtotal: Number(o.subtotal),
    desconto: Number(o.desconto),
    desconto_motivo: o.desconto_motivo,
    total: Number(o.total),
    created_at: o.created_at,
    aceito_em: o.aceito_em,
    concluido_em: o.concluido_em,
    items: (items ?? []).map((i) => ({
      id: i.id,
      descricao: i.descricao,
      detalhe: i.detalhe,
      quantidade: i.quantidade,
      valor_unitario: Number(i.valor_unitario),
      tipo: i.tipo,
    })),
    events: (events ?? []).flatMap((e) => e.status_para ? [{ status: e.status_para, at: e.created_at }] : []),
    mechanic,
    review: review ?? null,
  };
}

export async function createPhotoUploadUrl() {
  const path = `uploads/${crypto.randomUUID()}.jpg`;
  const { data, error } = await supabaseAdmin.storage.from("pedidos").createSignedUploadUrl(path);
  if (error || !data) throw new Error("Não foi possível preparar o envio da foto");
  return { path, token: data.token };
}

export async function createProofUploadUrl(token: string) {
  const o = await findOrderByToken(token);
  if (!o) throw new Error("Pedido não encontrado");
  if (o.forma_pagamento !== "pix" || o.status_pagamento === "pago") throw new Error("Este pedido não aceita comprovante");
  const path = `comprovantes/${o.id}/${crypto.randomUUID()}.jpg`;
  const { data, error } = await supabaseAdmin.storage.from("pedidos").createSignedUploadUrl(path);
  if (error || !data) throw new Error("Não foi possível preparar o envio");
  return { path, token: data.token };
}

export async function confirmProof(token: string, path: string) {
  const o = await findOrderByToken(token);
  if (!o) throw new Error("Pedido não encontrado");
  if (!path.startsWith(`comprovantes/${o.id}/`)) throw new Error("Arquivo inválido");
  const { error } = await supabaseAdmin
    .from("orders")
    .update({
      comprovante_path: path,
      status_pagamento: o.status_pagamento === "pendente" ? "aguardando_confirmacao" : o.status_pagamento,
    })
    .eq("id", o.id);
  if (error) throw new Error("Não foi possível salvar o comprovante");
  return { ok: true };
}

export async function submitReview(token: string, nota: number, comentario: string | null) {
  const o = await findOrderByToken(token);
  if (!o) throw new Error("Pedido não encontrado");
  if (o.status !== "concluido") throw new Error("Avaliação disponível após a conclusão");
  const { error } = await supabaseAdmin.from("reviews").insert({ order_id: o.id, mechanic_id: o.mechanic_id, nota, comentario });
  if (error) throw new Error(error.code === "23505" ? "Este pedido já foi avaliado" : "Não foi possível enviar a avaliação");
  return { ok: true };
}

export async function cancelOrder(token: string) {
  const o = await findOrderByToken(token);
  if (!o) throw new Error("Pedido não encontrado");
  if (!["solicitado", "procurando", "fila_admin"].includes(o.status)) throw new Error("O pedido já foi aceito; fale com o profissional");
  await supabaseAdmin.from("dispatch_offers").update({ status: "expirada", responded_at: new Date().toISOString() }).eq("order_id", o.id).eq("status", "pendente");
  await supabaseAdmin.from("orders").update({ status: "cancelado", status_pagamento: "cancelado" }).eq("id", o.id);
  return { ok: true };
}
