import type { Database } from "@/integrations/supabase/types";
import { formatDateTime } from "@/lib/format";
import { NavigationLinks } from "@/components/app/NavigationLinks";
import { scheduledOrders } from "./agenda";
import { STATUS_LABEL } from "./types";
type Order = Database["public"]["Tables"]["orders"]["Row"];
type Visit = Database["public"]["Tables"]["technical_visits"]["Row"];
export function MechanicAgenda({ orders, visits }: { orders: Order[]; visits: Visit[] }) {
  const scheduled = scheduledOrders(orders);
  const pending = visits.filter((v) => !["cancelada", "recusado", "visita_realizada", "orcamento_enviado", "aprovado", "em_execucao"].includes(v.status));
  const days = scheduled.reduce<Record<string, Order[]>>((acc, order) => {
    const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "full" }).format(new Date(order.agendado_para!));
    (acc[date] ??= []).push(order); return acc;
  }, {});
  return <section className="space-y-3" aria-label="Agenda do mecânico"><h2 className="text-lg">Agenda do mecânico</h2>
    <p className="text-muted-foreground">Serviços atribuídos em ordem de horário. Confira a janela da visita com o cliente antes de sair.</p>
    {!scheduled.length && <p>Nenhum serviço com horário marcado.</p>}
    {Object.entries(days).map(([day, list]) => <div key={day} className="space-y-2"><h3 className="font-bold capitalize text-primary">{day}</h3>{list.map((o) => <div key={o.id} className="space-y-1 rounded-xl border border-border bg-surface p-3">
      <p className="font-bold">{formatDateTime(o.agendado_para)} · #{o.numero} · {o.customer_nome}</p>
      <p>{o.modalidade === "retirada" ? "Retirada na oficina" : "Entrega / atendimento no local"} · {STATUS_LABEL[o.status]}</p><p>{o.descricao_problema ?? "Consulte os detalhes do chamado"}</p><p>{o.endereco}</p><NavigationLinks location={o} />
    </div>)}</div>)}
    <h3 className="font-bold">Visitas — janelas solicitadas</h3>
    {!pending.length && <p className="text-muted-foreground">Nenhuma visita pendente.</p>}
    {pending.map((v) => <div key={v.id} className="space-y-1 rounded-xl border border-border p-3"><p className="font-semibold">{v.protocolo} · {v.customer_nome}</p><p>{Array.isArray(v.janelas) ? v.janelas.filter((x) => typeof x === "string").join(" · ") : "Horário a combinar"}</p><p className="text-xs text-muted-foreground">Janela informada na solicitação em {formatDateTime(v.created_at)}. Confirme a data e o horário por WhatsApp.</p><p>{v.endereco}</p><NavigationLinks location={v} /><a className="text-primary underline" href={`https://wa.me/${v.customer_telefone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Confirmar horário no WhatsApp</a></div>)}
  </section>;
}
