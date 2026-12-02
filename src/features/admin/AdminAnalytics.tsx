import { useState } from "react";
import { Label } from "@/components/ui/label";
import { formatBRL } from "@/lib/format";
import { spDay } from "./metrics";
import { operationalMetrics, type CategoryLine } from "./operational-metrics";
import { Stat, selectCls, type Mechanic, type Order } from "./shared";

export function AdminAnalytics({ orders, mechanics, lines }: { orders: Order[]; mechanics: Mechanic[]; lines: CategoryLine[] }) {
  const [days, setDays] = useState(30);
  const since = spDay(new Date(Date.now() - (days - 1) * 86_400_000));
  const metrics = operationalMetrics(orders, lines, since);
  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Estatísticas</h2><div className="w-40 space-y-1"><Label htmlFor="metrics-period">Período</Label><select id="metrics-period" className={selectCls} value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={60}>Últimos 60 dias</option></select></div></div>
    <section className="grid grid-cols-2 gap-2" aria-label="Resultados do período">
      <Stat label="Chamados" value={metrics.total} />
      <Stat label="Recebido" value={formatBRL(metrics.revenue)} />
      <Stat label="Concluídos" value={`${metrics.conclusionRate}%`} hint={`${metrics.concluded} chamados`} />
      <Stat label="Cancelados" value={`${metrics.cancellationRate}%`} hint={`${metrics.cancelled} chamados`} />
      <Stat label="Novos mecânicos" value={mechanics.filter((m) => spDay(m.created_at) >= since).length} />
      <Stat label="Contas vinculadas" value={mechanics.filter((m) => m.user_id !== null).length} hint="Total de mecânicos com conta" />
    </section>
    <section className="space-y-2"><h3 className="font-bold">Recebido por categoria</h3><p className="text-xs text-muted-foreground">Valores dos itens de chamados pagos, antes dos descontos do chamado.</p>
      {!metrics.categories.length && <p className="text-sm text-muted-foreground">Nenhum recebimento no período.</p>}
      {metrics.categories.map((c) => <div key={c.name} className="flex justify-between gap-3 border-b border-border py-2 text-sm"><span>{c.name}</span><strong>{formatBRL(c.revenue)}</strong></div>)}
    </section>
    <section className="space-y-2"><h3 className="font-bold">Desempenho dos mecânicos</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="py-2 pr-3">Mecânico</th><th className="pr-3">Chamados</th><th className="pr-3">Concluídos</th><th>Aceite médio</th></tr></thead><tbody>{metrics.mechanics.map((m) => <tr key={m.id} className="border-b border-border"><td className="py-3 pr-3">{mechanics.find((x) => x.id === m.id)?.nome ?? "Mecânico removido"}</td><td>{m.total}</td><td>{m.concluded}</td><td>{m.responseMinutes === null ? "—" : `${m.responseMinutes} min`}</td></tr>)}</tbody></table></div>{!metrics.mechanics.length && <p className="text-sm text-muted-foreground">Nenhum atendimento atribuído no período.</p>}</section>
  </div>;
}