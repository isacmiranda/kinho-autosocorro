import { expect, it } from "vitest";
import { operationalMetrics, type OperationalOrder } from "./operational-metrics";

const order: OperationalOrder = { id: "o1", status: "concluido", status_pagamento: "pago", total: 180, created_at: "2026-12-02T14:00:00Z", aceito_em: "2026-12-02T14:08:00Z", mechanic_id: "m1" };
it("calcula conclusão e cancelamento com todos os chamados do período", () => {
  const m = operationalMetrics([order, { ...order, id: "o2", status: "cancelado", status_pagamento: "cancelado" }], [], "2026-12-02");
  expect(m.conclusionRate).toBe(50); expect(m.cancellationRate).toBe(50);
});
it("só soma categorias e recebimento dos chamados pagos", () => {
  const m = operationalMetrics([order, { ...order, id: "o2", total: 999, status_pagamento: "pendente" }], [{ orderId: "o1", category: "Bateria", amount: 180 }, { orderId: "o2", category: "Bateria", amount: 999 }], "2026-12-02");
  expect(m.revenue).toBe(180); expect(m.categories).toEqual([{ name: "Bateria", revenue: 180 }]);
});
it("calcula aceite por mecânico em minutos", () => {
  expect(operationalMetrics([order], [], "2026-12-02").mechanics[0]?.responseMinutes).toBe(8);
});
it("exclui pedidos anteriores ao período no horário de São Paulo", () => {
  expect(operationalMetrics([{ ...order, created_at: "2026-12-02T01:00:00Z" }], [], "2026-12-02").total).toBe(0);
});