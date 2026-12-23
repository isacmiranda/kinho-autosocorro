import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDateTime, orderNumber, whatsappLink } from "@/lib/format";
import { FULFILLMENT_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL } from "@/features/orders/types";
import { Card, Pill, selectCls, type Mechanic, type Order } from "./shared";
import { isActive, isWaiting } from "./metrics";
import { AiSummary } from "@/features/ai/AiSummary";
import { OrderPhotos } from "@/features/orders/OrderPhotos";
import { NavigationLinks } from "@/components/app/NavigationLinks";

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
      <NewOrderForm onCreated={onChange} />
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
  const [editing, setEditing] = useState(false);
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
      <p className="font-semibold text-primary">{o.modalidade === "retirada" ? FULFILLMENT_LABEL.retirada : FULFILLMENT_LABEL.entrega}</p>
      <p>{v.marca} {v.modelo} {v.placa && `· ${v.placa}`}</p>
      <p className="text-muted-foreground">{o.endereco}{o.referencia && ` · ${o.referencia}`}</p>
      {o.descricao_problema && <p>{o.descricao_problema}</p>}
      <NavigationLinks location={o} />
      <OrderPhotos orderId={o.id} count={o.fotos.length} />
      <AiSummary orderId={o.id} initial={o.ai_resumo} hasProblem={!!o.descricao_problema || o.fotos.length > 0} />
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
        <Button variant="outline" onClick={() => setEditing(!editing)}>Editar</Button>
        <Button variant="outline" className="text-destructive" disabled={busy} onClick={() => {
          if (!confirm(`Excluir de vez o chamado ${orderNumber(o.numero)}? Não dá para desfazer.`)) return;
          run(() => supabase.rpc("admin_delete_order", { _id: o.id }), "Chamado excluído");
        }}>Excluir</Button>
      </div>
      {editing && <EditOrderForm o={o} onDone={() => { setEditing(false); onChange(); }} />}
    </Card>
  );
}

type OrderStatus = Database["public"]["Enums"]["order_status"];
type PayMethod = Database["public"]["Enums"]["payment_method"];

function EditOrderForm({ o, onDone }: { o: Order; onDone: () => void }) {
  const [f, setF] = useState({ customer_nome: o.customer_nome, customer_telefone: o.customer_telefone, endereco: o.endereco ?? "", descricao_problema: o.descricao_problema ?? "", total: String(o.total), status: o.status as OrderStatus, forma_pagamento: o.forma_pagamento as PayMethod });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const total = Number(f.total.replace(",", "."));
    if (!Number.isFinite(total) || total < 0) { toast.error("Valor inválido"); return; }
    setSaving(true);
    const { error } = await supabase.from("orders").update({ ...f, total, endereco: f.endereco || null, descricao_problema: f.descricao_problema || null }).eq("id", o.id);
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar"); return; }
    toast.success("Chamado atualizado"); onDone();
  }
  return (
    <form onSubmit={save} className="space-y-2 border-t border-border pt-3">
      <p className="font-semibold">Modalidade: {o.modalidade === "retirada" ? FULFILLMENT_LABEL.retirada : FULFILLMENT_LABEL.entrega}</p>
      <OrderFields f={f} setF={setF} />
      <div className="space-y-1">
        <Label htmlFor={`st-${o.id}`}>Situação</Label>
        <select id={`st-${o.id}`} className={selectCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as OrderStatus })}>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
        </select>
      </div>
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando…" : "Salvar alterações"}</Button>
    </form>
  );
}

type Fields = { customer_nome: string; customer_telefone: string; endereco: string; descricao_problema: string; total: string; forma_pagamento: PayMethod };

function OrderFields<T extends Fields>({ f, setF }: { f: T; setF: (v: T) => void }) {
  const txt: [keyof Fields, string][] = [["customer_nome", "Nome do cliente"], ["customer_telefone", "Telefone / WhatsApp"], ["endereco", "Endereço"], ["descricao_problema", "Problema"], ["total", "Valor total (R$)"]];
  return (
    <>
      {txt.map(([k, l]) => (
        <div key={k} className="space-y-1">
          <Label htmlFor={`of-${k}`}>{l}</Label>
          <Input id={`of-${k}`} value={f[k]} inputMode={k === "total" ? "decimal" : k === "customer_telefone" ? "tel" : undefined} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </div>
      ))}
      <div className="space-y-1">
        <Label htmlFor="of-pay">Pagamento</Label>
        <select id="of-pay" className={selectCls} value={f.forma_pagamento} onChange={(e) => setF({ ...f, forma_pagamento: e.target.value as PayMethod })}>
          {(Object.keys(PAYMENT_LABEL) as PayMethod[]).map((k) => <option key={k} value={k}>{PAYMENT_LABEL[k]}</option>)}
        </select>
      </div>
    </>
  );
}

const EMPTY_ORDER = { customer_nome: "", customer_telefone: "", endereco: "", descricao_problema: "", total: "", forma_pagamento: "pix" as PayMethod, veiculo: "" };

function NewOrderForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY_ORDER);
  const [saving, setSaving] = useState(false);
  if (!open) return <Button className="w-full" onClick={() => setOpen(true)}>Novo chamado</Button>;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.customer_nome.trim().length < 2) { toast.error("Informe o nome do cliente"); return; }
    if (f.customer_telefone.replace(/\D/g, "").length < 10) { toast.error("Informe o telefone com DDD"); return; }
    const total = Number((f.total || "0").replace(",", "."));
    if (!Number.isFinite(total) || total < 0) { toast.error("Valor inválido"); return; }
    setSaving(true);
    const { error } = await supabase.rpc("admin_create_order", { _nome: f.customer_nome, _telefone: f.customer_telefone, _veiculo: { modelo: f.veiculo }, _endereco: f.endereco, _problema: f.descricao_problema, _total: total, _forma: f.forma_pagamento });
    setSaving(false);
    if (error) { toast.error("Não foi possível criar o chamado"); return; }
    toast.success("Chamado criado. Atribua um mecânico na fila."); setF(EMPTY_ORDER); setOpen(false); onCreated();
  }
  return (
    <Card>
      <form onSubmit={save} className="space-y-2">
        <h3 className="text-base">Novo chamado</h3>
        <OrderFields f={f} setF={setF} />
        <div className="space-y-1">
          <Label htmlFor="of-veic">Veículo (modelo / placa)</Label>
          <Input id="of-veic" value={f.veiculo} onChange={(e) => setF({ ...f, veiculo: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => { setOpen(false); setF(EMPTY_ORDER); }}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando…" : "Criar"}</Button>
        </div>
      </form>
    </Card>
  );
}
