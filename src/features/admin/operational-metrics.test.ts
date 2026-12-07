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
it("calcula a receita de cada mecânico somente com seus chamados pagos", () => {
  const m = operationalMetrics([
    order,
    { ...order, id: "o2", mechanic_id: "m2", total: 250 },
    { ...order, id: "o3", total: 999, status_pagamento: "pendente" },
  ], [], "2026-12-02");
  expect(m.mechanics.find((metric) => metric.id === "m1")).toMatchObject({ paid: 1, revenue: 180 });
  expect(m.mechanics.find((metric) => metric.id === "m2")).toMatchObject({ paid: 1, revenue: 250 });
});
it("mantém receita sem mecânico no total e fora da receita individual", () => {
  const m = operationalMetrics([order, { ...order, id: "o2", mechanic_id: null, total: 90 }], [], "2026-12-02");
  expect(m.revenue).toBe(270);
  expect(m.unassigned).toEqual({ paid: 1, revenue: 90 });
  expect(m.mechanics).toHaveLength(1);
});
it("calcula quantidade de pagamentos e ticket médio do período", () => {
  const m = operationalMetrics([order, { ...order, id: "o2", total: 120 }], [], "2026-12-02");
  expect(m.paidOrders).toBe(2);
  expect(m.averageTicket).toBe(150);
});