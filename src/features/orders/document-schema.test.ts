import { describe, expect, it } from "vitest";
import { signatureSchema, sameDocumentContent, documentSnapshotSchema } from "./document-schema";
const snapshot = documentSnapshotSchema.parse({ order: { id: "00000000-0000-4000-8000-000000000001", numero: 1, customer_nome: "Cliente", customer_telefone: "11999999999", veiculo: {}, endereco: null, descricao_problema: null, status: "em_atendimento", forma_pagamento: "pix", status_pagamento: "pendente", subtotal: 100, total: 90, desconto: 10, desconto_motivo: "Acordado", modalidade: "retirada", created_at: "2026-12-24T00:00:00Z", agendado_para: null, mechanic_id: null }, items: [{ descricao: "Serviço", detalhe: null, quantidade: 1, valor_unitario: 100 }], mechanicName: "Mecânico" });
const strokes = [[{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.4 }]];
describe("OS assinada", () => {
  it("exige assinatura do cliente", () => expect(signatureSchema.safeParse({ orderId: snapshot.order.id, snapshot, customer: [], mechanic: strokes }).success).toBe(false));
  it("exige assinatura do mecânico", () => expect(signatureSchema.safeParse({ orderId: snapshot.order.id, snapshot, customer: strokes, mechanic: [] }).success).toBe(false));
  it("aceita as duas assinaturas normalizadas", () => expect(signatureSchema.safeParse({ orderId: snapshot.order.id, snapshot, customer: strokes, mechanic: strokes }).success).toBe(true));
  it("exige nova versão quando os valores mudam", () => expect(sameDocumentContent(snapshot, { ...snapshot, order: { ...snapshot.order, total: 120 } })).toBe(false));
  it("exige nova versão quando os itens mudam", () => expect(sameDocumentContent(snapshot, { ...snapshot, items: [{ ...snapshot.items[0]!, quantidade: 2 }] })).toBe(false));
  it("conclusão e confirmação de pagamento não alteram os valores assinados", () => expect(sameDocumentContent(snapshot, { ...snapshot, order: { ...snapshot.order, status: "concluido", status_pagamento: "pago" } })).toBe(true));
});
