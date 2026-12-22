import { createServerFn } from "@tanstack/react-start";
import type { CatalogCategory, PublicSettings } from "./types";

export const getCatalog = createServerFn({ method: "GET" }).handler(async (): Promise<CatalogCategory[]> => {
  const { createPublicServerClient } = await import("@/lib/supabase-public.server");
  const sb = createPublicServerClient();
  const { data, error } = await sb
    .from("service_categories")
    .select(
      "id, slug, nome, descricao, icone, ordem, sob_orcamento, atendimento_externo, services(id, nome, descricao, tipo, preco_base, permite_instalacao, imagem_url, ordem, ativo)",
    )
    .eq("ativo", true)
    .order("ordem");
  if (error) {
    console.error("getCatalog", error);
    throw new Error("Não foi possível carregar o catálogo");
  }
  const imagePaths = (data ?? []).flatMap((c) => (c.services ?? []).flatMap((s) => s.imagem_url && !/^https?:\/\//.test(s.imagem_url) ? [s.imagem_url] : []));
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: signedImages } = imagePaths.length
    ? await supabaseAdmin.storage.from("catalogo").createSignedUrls(imagePaths, 3600)
    : { data: [] };
  const signedByPath = new Map((signedImages ?? []).map((image) => [image.path, image.signedUrl]));
  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    nome: c.nome,
    descricao: c.descricao,
    icone: c.icone,
    ordem: c.ordem,
    sob_orcamento: c.sob_orcamento,
    atendimento_externo: c.atendimento_externo,
    services: (c.services ?? [])
      .filter((s) => s.ativo)
      .sort((a, b) => a.ordem - b.ordem)
      .map((s) => ({
        id: s.id,
        nome: s.nome,
        descricao: s.descricao,
        tipo: s.tipo,
        preco_base: s.preco_base === null ? null : Number(s.preco_base),
        permite_instalacao: s.permite_instalacao,
        imagem_url: s.imagem_url && !/^https?:\/\//.test(s.imagem_url) ? signedByPath.get(s.imagem_url) ?? null : s.imagem_url,
        ordem: s.ordem,
      })),
  }));
});

export const getPublicSettings = createServerFn({ method: "GET" }).handler(async (): Promise<PublicSettings> => {
  const { createPublicServerClient } = await import("@/lib/supabase-public.server");
  const sb = createPublicServerClient();
  const { data, error } = await sb.from("app_settings").select("chave, valor").eq("publico", true);
  if (error) {
    console.error("getPublicSettings", error);
    throw new Error("Não foi possível carregar as configurações");
  }
  const map = Object.fromEntries((data ?? []).map((r) => [r.chave, r.valor])) as Record<string, unknown>;
  return {
    nome_negocio: (map.nome_negocio as string) ?? "Kinho Mecânica",
    whatsapp_plantao: (map.whatsapp_plantao as string) ?? "",
    endereco: (map.endereco as string) ?? "",
    locomocao_padrao: Number(map.locomocao_padrao ?? 80),
    locomocao_limites: (map.locomocao_limites as { min: number; max: number }) ?? { min: 0, max: 200 },
    instalacao_padrao: Number(map.instalacao_padrao ?? 0),
    visita_tecnica_valor: map.visita_tecnica_valor == null ? null : Number(map.visita_tecnica_valor),
    pix: map.pix as PublicSettings["pix"],
    controlador: (map.controlador as PublicSettings["controlador"]) ?? {
      razao_social: null,
      cnpj: null,
      email_dpo: null,
    },
  };
});

export const getAvailableCount = createServerFn({ method: "GET" }).handler(async (): Promise<number> => {
  const { createPublicServerClient } = await import("@/lib/supabase-public.server");
  const sb = createPublicServerClient();
  const { data, error } = await sb.rpc("count_available_mechanics");
  if (error) {
    console.error("getAvailableCount", error);
    return 0;
  }
  return data ?? 0;
});
