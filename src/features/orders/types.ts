export type OrderStatus =
  | "solicitado"
  | "procurando"
  | "aceito"
  | "a_caminho"
  | "no_local"
  | "em_atendimento"
  | "concluido"
  | "cancelado"
  | "fila_admin";

export type PaymentStatus = "pendente" | "aguardando_confirmacao" | "pago" | "cancelado";
export type PaymentMethod = "pix" | "cartao_local" | "dinheiro_local";

export interface PublicOrder {
  id: string;
  numero: number;
  status: OrderStatus;
  urgencia: "imediato" | "agendado";
  modalidade: "entrega" | "retirada";
  agendado_para: string | null;
  customer_nome: string;
  veiculo: { marca?: string; modelo?: string; placa?: string };
  descricao_problema: string | null;
  fotos_urls: string[];
  endereco: string | null;
  forma_pagamento: PaymentMethod;
  status_pagamento: PaymentStatus;
  troco_para: number | null;
  tem_comprovante: boolean;
  subtotal: number;
  desconto: number;
  desconto_motivo: string | null;
  total: number;
  created_at: string;
  aceito_em: string | null;
  concluido_em: string | null;
  items: {
    id: string;
    descricao: string;
    detalhe: string | null;
    quantidade: number;
    valor_unitario: number;
    tipo: "catalogo" | "avulso" | "locomocao" | "instalacao";
  }[];
  events: { status: OrderStatus; at: string }[];
  mechanic: {
    nome: string;
    foto_url: string | null;
    rating_avg: number;
    rating_count: number;
    telefone: string | null;
  } | null;
  review: { nota: number; comentario: string | null } | null;
}

export const ORDER_TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: "solicitado", label: "Solicitado" },
  { status: "procurando", label: "Procurando profissional" },
  { status: "aceito", label: "Aceito" },
  { status: "a_caminho", label: "A caminho" },
  { status: "no_local", label: "No local" },
  { status: "em_atendimento", label: "Em atendimento" },
  { status: "concluido", label: "Concluído" },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  solicitado: "Solicitado",
  procurando: "Procurando profissional",
  aceito: "Aceito",
  a_caminho: "A caminho",
  no_local: "No local",
  em_atendimento: "Em atendimento",
  concluido: "Concluído",
  cancelado: "Cancelado",
  fila_admin: "Localizando profissional",
};

export const FULFILLMENT_LABEL: Record<PublicOrder["modalidade"], string> = {
  entrega: "Entrega / atendimento no local",
  retirada: "Retirada na oficina",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  pix: "Pix",
  cartao_local: "Cartão no local (maquininha)",
  dinheiro_local: "Dinheiro no local",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pendente: "Pendente",
  aguardando_confirmacao: "Aguardando confirmação",
  pago: "Pago",
  cancelado: "Cancelado",
};
