import { describe, expect, it } from "vitest";
import { computeMetrics } from "./metrics";

const now = new Date("2026-11-20T15:00:00Z"); // 12:00 em São Paulo

describe("computeMetrics", () => {
  it("só soma no faturamento pedidos pagos", () => {
    const m = computeMetrics([
      { status: "concluido", status_pagamento: "pago", total: 150, created_at: "2026-11-20T13:00:00Z", aceito_em: null },
      { status: "concluido", status_pagamento: "pendente", total: 999, created_at: "2026-11-20T13:00:00Z", aceito_em: null },
    ], now);
    expect(m.faturamentoHoje).toBe(150);
    expect(m.faturamentoMes).toBe(150);
  });

  it("usa o dia de São Paulo, não o dia UTC", () => {
    // 01:00 UTC do dia 20 = 22:00 do dia 19 em São Paulo
    const m = computeMetrics([
      { status: "concluido", status_pagamento: "pago", total: 80, created_at: "2026-11-20T01:00:00Z", aceito_em: null },
    ], now);
    expect(m.chamadosHoje).toBe(0);
    expect(m.faturamentoHoje).toBe(0);
    expect(m.faturamentoMes).toBe(80);
  });

  it("calcula o tempo médio até o aceite em minutos", () => {
    const m = computeMetrics([
      { status: "aceito", status_pagamento: "pendente", total: 0, created_at: "2026-11-20T14:00:00Z", aceito_em: "2026-11-20T14:04:00Z" },
      { status: "aceito", status_pagamento: "pendente", total: 0, created_at: "2026-11-20T14:00:00Z", aceito_em: "2026-11-20T14:10:00Z" },
    ], now);
    expect(m.tempoMedioAceiteMin).toBe(7);
    expect(m.ativos).toBe(2);
  });

  it("conta a fila de transbordo", () => {
    const m = computeMetrics([
      { status: "fila_admin", status_pagamento: "pendente", total: 0, created_at: "2026-11-20T14:00:00Z", aceito_em: null },
    ], now);
    expect(m.fila).toBe(1);
  });
});
