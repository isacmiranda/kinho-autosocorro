import { spDay, type MetricOrder } from "./metrics";

export interface OperationalOrder extends MetricOrder {
  id: string;
  mechanic_id: string | null;
}
export interface CategoryLine { orderId: string; category: string; amount: number }

export function operationalMetrics(orders: OperationalOrder[], lines: CategoryLine[], since: string) {
  const selected = orders.filter((o) => spDay(o.created_at) >= since);
  const concluded = selected.filter((o) => o.status === "concluido").length;
  const cancelled = selected.filter((o) => o.status === "cancelado").length;
  const paid = selected.filter((o) => o.status_pagamento === "pago");
  const revenue = paid.reduce((sum, o) => sum + Number(o.total), 0);
  const unassignedPaid = paid.filter((o) => !o.mechanic_id);
  const paidIds = new Set(paid.map((o) => o.id));
  const categories = new Map<string, number>();
  for (const line of lines) if (paidIds.has(line.orderId)) categories.set(line.category, (categories.get(line.category) ?? 0) + line.amount);
  const mechanics = new Map<string, { total: number; minutes: number; accepted: number; concluded: number; paid: number; revenue: number }>();
  for (const order of selected) {
    if (!order.mechanic_id) continue;
    const metric = mechanics.get(order.mechanic_id) ?? { total: 0, minutes: 0, accepted: 0, concluded: 0, paid: 0, revenue: 0 };
    metric.total++;
    if (order.status === "concluido") metric.concluded++;
    if (order.status_pagamento === "pago") {
      metric.paid++;
      metric.revenue += Number(order.total);
    }
    if (order.aceito_em) {
      const minutes = (Date.parse(order.aceito_em) - Date.parse(order.created_at)) / 60_000;
      if (Number.isFinite(minutes) && minutes >= 0) { metric.minutes += minutes; metric.accepted++; }
    }
    mechanics.set(order.mechanic_id, metric);
  }
  return {
    total: selected.length, concluded, cancelled,
    conclusionRate: selected.length ? Math.round(concluded / selected.length * 100) : 0,
    cancellationRate: selected.length ? Math.round(cancelled / selected.length * 100) : 0,
    revenue,
    paidOrders: paid.length,
    averageTicket: paid.length ? revenue / paid.length : 0,
    unassigned: {
      paid: unassignedPaid.length,
      revenue: unassignedPaid.reduce((sum, order) => sum + Number(order.total), 0),
    },
    categories: [...categories].map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue),
    mechanics: [...mechanics].map(([id, m]) => ({ id, total: m.total, concluded: m.concluded, paid: m.paid, revenue: m.revenue, responseMinutes: m.accepted ? Math.round(m.minutes / m.accepted) : null })),
  };
}