export interface MetricOrder {
  status: string;
  status_pagamento: string;
  total: number | string;
  created_at: string;
  aceito_em: string | null;
}

/** Calendar day (YYYY-MM-DD) in São Paulo time. */
export function spDay(d: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(d));
}

const ACTIVE = ["aceito", "a_caminho", "no_local", "em_atendimento"];
const WAITING = ["solicitado", "procurando", "fila_admin"];

export function computeMetrics(orders: MetricOrder[], now: Date = new Date()) {
  const today = spDay(now);
  const month = today.slice(0, 7);
  let chamadosHoje = 0, concluidosHoje = 0, faturamentoHoje = 0, faturamentoMes = 0, fila = 0, ativos = 0;
  let respSum = 0, respCount = 0;
  for (const o of orders) {
    const day = spDay(o.created_at);
    if (day === today) {
      chamadosHoje++;
      if (o.status === "concluido") concluidosHoje++;
    }
    if (o.status_pagamento === "pago") {
      const v = Number(o.total) || 0;
      if (day === today) faturamentoHoje += v;
      if (day.startsWith(month)) faturamentoMes += v;
    }
    if (o.status === "fila_admin") fila++;
    if (ACTIVE.includes(o.status)) ativos++;
    if (o.aceito_em) {
      const diff = (new Date(o.aceito_em).getTime() - new Date(o.created_at).getTime()) / 60_000;
      if (diff >= 0) { respSum += diff; respCount++; }
    }
  }
  return {
    chamadosHoje,
    concluidosHoje,
    faturamentoHoje: Math.round(faturamentoHoje * 100) / 100,
    faturamentoMes: Math.round(faturamentoMes * 100) / 100,
    fila,
    ativos,
    tempoMedioAceiteMin: respCount ? Math.round(respSum / respCount) : null,
  };
}

export function isWaiting(status: string) {
  return WAITING.includes(status);
}
export function isActive(status: string) {
  return ACTIVE.includes(status);
}
