import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDateTime, orderNumber, whatsappLink } from "@/lib/format";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL } from "@/features/orders/types";
import { Card, Pill, selectCls, type Mechanic, type Order } from "./shared";
import { isActive, isWaiting } from "./metrics";

type Filter = "fila" | "andamento" | "pagamento" | "todos";

export function AdminOrders({ orders, mechanics, onChange }: { orders: Order[]; mechanics: Mechanic[]; onChange: () => void }) {
  const [filter, setFilter] = useState<Filter>("fila");
  const list = orders.filter((o) =>
    filter === "fila" ? isWaiting(o.status)
      : filter === "andamento" ? isActive(o.status)
      : filter === "pagamento" ? o.status !== "cancelado" && o.status_pagamento !== "pago" && o.status_pagamento !== "cancelado" && (o.status === "concluido" || o.status_pagamento === "aguardando_confirmacao")
      : true,
  );
  const counts = {
    fila: orders.filter((o) => isWaiting(o.status)).length,
    andamento: orders.filter((o) => isActive(o.status)).length,
    pagamento: orders.filter((o) => o.status !== "cancelado" && o.status_pagamento !== "pago" && o.status_pagamento !== "cancelado" && (o.status === "concluido" || o.status_pagamento === "aguardando_confirmacao")).length,
  };
  const approved = mechanics.filter((m) => m.status_cadastro === "aprovado");
  const mechName = (id: string | null) => mechanics.find((m) => m.id === id)?.nome ?? "—";

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {([["fila", `Aguardando (${counts.fila})`], ["andamento", `Em andamento (${counts.andamento})`], ["pagamento", `A receber (${counts.pagamento})`], ["todos", "Todos"]] as const).map(([k, l]) => (
          <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)} className="shrink-0">{l}</Button>
        ))}
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum chamado aqui.</p>}
      {list.map((o) => <OrderRow key={o.id} o={o} approved={approved} mechName={mechName(o.mechanic_id)} onChange={onChange} />)}
    </div>
  );
}

function OrderRow({ o, approved, mechName, onChange }: { o: Order; approved: Mechanic[]; mechName: string; onChange: () => void }) {
  const [mech, setMech] = useState("");
  const [busy, setBusy] = useState(false);
  const v = (o.veiculo ?? {}) as Record<string, string>;

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) toast.error(error.message.includes("nao") ? "Não foi possível: " + error.message : "Não foi possível concluir a ação");
    else { toast.success(ok); onChange(); }
  }
  async function verComprovante() {
    if (!o.comprovante_path) return;
    const { data, error } = await supabase.storage.from("pedidos").createSignedUrl(o.comprovante_path, 300);
    if (error || !data) { toast.error("Não foi possível abrir o comprovante"); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  }

  const waiting = isWaiting(o.status);
  const canPay = o.status !== "cancelado" && o.status_pagamento !== "pago";
  const canCancel = o.status !== "concluido" && o.status !== "cancelado";
  return (
    <Card className={o.status === "fila_admin" ? "border-primary" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{orderNumber(o.numero)} · {o.customer_nome}</p>
        <Pill tone={o.status === "fila_admin" ? "primary" : o.status === "cancelado" ? "danger" : "muted"}>
          {o.status === "fila_admin" ? "Sem mecânico — atribuir" : STATUS_LABEL[o.status]}
        </Pill>
      </div>
      <p>{v.marca} {v.modelo} {v.placa && `· ${v.placa}`}</p>
      <p className="text-muted-foreground">{o.endereco}{o.referencia && ` · ${o.referencia}`}</p>
      {o.descricao_problema && <p>{o.descricao_problema}</p>}
      <p className="text-muted-foreground">
        {formatDateTime(o.created_at)} · {o.urgencia === "agendado" ? `Agendado ${formatDateTime(o.agendado_para)}` : "Imediato"} · Mecânico: {mechName}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold">{formatBRL(o.total)}</span>
        <span className="text-muted-foreground">{PAYMENT_LABEL[o.forma_pagamento]}</span>
        <Pill tone={o.status_pagamento === "pago" ? "ok" : o.status_pagamento === "aguardando_confirmacao" ? "primary" : "muted"}>{PAYMENT_STATUS_LABEL[o.status_pagamento]}</Pill>
      </div>

      {waiting && (
        <div className="flex gap-2">
          <select aria-label="Escolher mecânico" className={selectCls} value={mech} onChange={(e) => setMech(e.target.value)}>
            <option value="">Escolher mecânico…</option>
            {approved.map((m) => <option key={m.id} value={m.id}>{m.nome} · {m.status_disponibilidade}</option>)}
          </select>
          <Button disabled={!mech || busy} onClick={() => run(() => supabase.rpc("admin_assign_order", { _order_id: o.id, _mechanic_id: mech }), "Mecânico atribuído")}>Atribuir</Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <a className="tap flex min-h-10 items-center justify-center rounded-xl border border-border font-semibold" href={whatsappLink(o.customer_telefone, `Olá ${o.customer_nome.split(" ")[0]}, aqui é da Kinho Mecânica sobre o chamado ${orderNumber(o.numero)}.`)} target="_blank" rel="noreferrer">WhatsApp</a>
        {o.comprovante_path && <Button variant="outline" onClick={verComprovante}>Ver comprovante</Button>}
        {canPay && <Button variant="outline" disabled={busy} onClick={() => run(() => supabase.from("orders").update({ status_pagamento: "pago" }).eq("id", o.id), "Pagamento confirmado")}>Confirmar pagamento</Button>}
        {canCancel && (
          <Button variant="outline" className="text-destructive" disabled={busy} onClick={() => {
            if (!confirm(`Cancelar o chamado ${orderNumber(o.numero)}?`)) return;
            run(() => supabase.from("orders").update({ status: "cancelado", ...(o.status_pagamento !== "pago" ? { status_pagamento: "cancelado" as const } : {}) }).eq("id", o.id), "Chamado cancelado");
          }}>Cancelar</Button>
        )}
      </div>
    </Card>
  );
}
