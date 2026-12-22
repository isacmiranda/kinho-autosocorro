import { useState } from "react";
import { Label } from "@/components/ui/label";
import { formatBRL } from "@/lib/format";
import { AdminCatalog } from "./AdminCatalog";
import { spDay } from "./metrics";
import { operationalMetrics, type CategoryLine } from "./operational-metrics";
import { Stat, selectCls, type Mechanic, type Order } from "./shared";

export function AdminBilling({ orders, mechanics, lines }: { orders: Order[]; mechanics: Mechanic[]; lines: CategoryLine[] }) {
  const [days, setDays] = useState(30);
  const since = spDay(new Date(Date.now() - (days - 1) * 86_400_000));
  const metrics = operationalMetrics(orders, lines, since);
  const mechanicRevenue = [...metrics.mechanics].sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-8">
      <section className="space-y-4" aria-labelledby="billing-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="billing-title" className="text-lg font-bold">Cobrança</h2>
            <p className="text-xs text-muted-foreground">Receita dos chamados pagos no período selecionado.</p>
          </div>
          <div className="w-full space-y-1 sm:w-40">
            <Label htmlFor="billing-period">Período</Label>
            <select id="billing-period" className={selectCls} value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={60}>Últimos 60 dias</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-3" aria-label="Resumo da receita">
          <Stat label="Receita recebida" value={formatBRL(metrics.revenue)} />
          <Stat label="Chamados pagos" value={metrics.paidOrders} />
          <Stat label="Ticket médio" value={formatBRL(metrics.averageTicket)} />
        </div>

        <section className="space-y-2" aria-labelledby="mechanic-revenue-title">
          <h3 id="mechanic-revenue-title" className="font-bold">Receita por mecânico</h3>
          <p className="text-xs text-muted-foreground">Valores líquidos dos chamados pagos, já considerando os descontos.</p>
          {mechanicRevenue.length || metrics.unassigned.paid ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3">Mecânico</th>
                    <th className="pr-3">Pagos</th>
                    <th className="pr-3">Receita</th>
                    <th>Ticket médio</th>
                  </tr>
                </thead>
                <tbody>
                  {mechanicRevenue.map((metric) => (
                    <tr key={metric.id} className="border-b border-border">
                      <td className="py-3 pr-3">{mechanics.find((mechanic) => mechanic.id === metric.id)?.nome ?? "Mecânico removido"}</td>
                      <td className="pr-3">{metric.paid}</td>
                      <td className="pr-3 font-semibold">{formatBRL(metric.revenue)}</td>
                      <td>{metric.paid ? formatBRL(metric.revenue / metric.paid) : "—"}</td>
                    </tr>
                  ))}
                  {metrics.unassigned.paid > 0 && (
                    <tr className="border-b border-border">
                      <td className="py-3 pr-3">Sem mecânico atribuído</td>
                      <td className="pr-3">{metrics.unassigned.paid}</td>
                      <td className="pr-3 font-semibold">{formatBRL(metrics.unassigned.revenue)}</td>
                      <td>{formatBRL(metrics.unassigned.revenue / metrics.unassigned.paid)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum recebimento no período.</p>
          )}
        </section>
      </section>

      <section className="space-y-3" aria-labelledby="service-prices-title">
        <div>
          <h2 id="service-prices-title" className="text-lg font-bold">Catálogo, fotos e preços</h2>
          <p className="text-xs text-muted-foreground">Gerencie produtos e serviços, personalize os valores e deixe o preço em branco para orçamento.</p>
        </div>
        <AdminCatalog />
      </section>
    </div>
  );
}
