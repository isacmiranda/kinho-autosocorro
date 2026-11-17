export interface CatalogService {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: "produto" | "servico";
  preco_base: number | null;
  permite_instalacao: boolean;
  imagem_url: string | null;
  ordem: number;
}

export interface CatalogCategory {
  id: string;
  slug: string;
  nome: string;
  descricao: string | null;
  icone: string;
  ordem: number;
  sob_orcamento: boolean;
  atendimento_externo: boolean;
  services: CatalogService[];
}

export interface PixSettings {
  chave: string;
  tipo: string;
  beneficiario: string;
  banco: string;
  cidade: string;
}

export interface PublicSettings {
  nome_negocio: string;
  atendimento_24h: boolean;
  whatsapp_plantao: string;
  endereco: string;
  locomocao_padrao: number;
  locomocao_limites: { min: number; max: number };
  instalacao_padrao: number;
  visita_tecnica_valor: number | null;
  pix: PixSettings;
  controlador: { razao_social: string | null; cnpj: string | null; email_dpo: string | null };
}
