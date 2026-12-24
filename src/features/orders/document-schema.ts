import { z } from "zod";
export const strokeSchema = z.array(z.array(z.object({ x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) })).min(2).max(2000)).max(100);
export type Strokes = z.infer<typeof strokeSchema>;
export const documentSnapshotSchema = z.object({
  order: z.object({ id: z.string().uuid(), numero: z.number(), customer_nome: z.string(), customer_telefone: z.string(), veiculo: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])), endereco: z.string().nullable(), descricao_problema: z.string().nullable(), status: z.enum(["solicitado", "procurando", "aceito", "a_caminho", "no_local", "em_atendimento", "concluido", "cancelado", "fila_admin"]), forma_pagamento: z.enum(["pix", "cartao_local", "dinheiro_local"]), status_pagamento: z.enum(["pendente", "aguardando_confirmacao", "pago", "cancelado"]), subtotal: z.number(), total: z.number(), desconto: z.number(), desconto_motivo: z.string().nullable(), modalidade: z.enum(["entrega", "retirada"]), created_at: z.string(), agendado_para: z.string().nullable(), mechanic_id: z.string().nullable() }),
  items: z.array(z.object({ descricao: z.string(), detalhe: z.string().nullable(), quantidade: z.number(), valor_unitario: z.number() })), mechanicName: z.string(),
});
export type DocumentSnapshot = z.infer<typeof documentSnapshotSchema>;
export const signatureSchema = z.object({ orderId: z.string().uuid(), customer: strokeSchema.min(1), mechanic: strokeSchema.min(1), snapshot: documentSnapshotSchema });
export function sameDocumentContent(a: DocumentSnapshot, b: DocumentSnapshot) {
  const clean = (s: DocumentSnapshot) => ({ ...s, order: { ...s.order, status: null, status_pagamento: null } });
  return JSON.stringify(clean(a)) === JSON.stringify(clean(b));
}
export const DRAFT_MARK = "RASCUNHO, SEM VALIDADE COMO COMPROVANTE";
