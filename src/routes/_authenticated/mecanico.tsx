import { useSession } from "@/hooks/use-session";
import { MechanicAgenda } from "@/features/orders/MechanicAgenda";
import { OrderDocument } from "@/features/orders/OrderDocument";
import { nextOrderStep, canSeeRevenue } from "@/features/orders/agenda";
import { Link } from "@tanstack/react-router";
import { AiSummary } from "@/features/ai/AiSummary";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatBRL, formatDateTime } from "@/lib/format";
import { PAYMENT_LABEL } from "@/features/orders/types";
import { OrderPhotos } from "@/features/orders/OrderPhotos";
import { NavigationLinks } from "@/components/app/NavigationLinks";
import { useCallAlert } from "@/hooks/use-call-alert";
import { useRef } from "react";

type Mech = Database["public"]["Tables"]["mechanics"]["Row"];
type Order = Database["public"]["Tables"]["orders"]["Row"];
type Visit = Database["public"]["Tables"]["technical_visits"]["Row"];
type Offer = Database["public"]["Tables"]["dispatch_offers"]["Row"];
type OStatus = Database["public"]["Enums"]["order_status"];

const NEXT: Partial<Record<OStatus, [OStatus, string]>> = {
  aceito: ["a_caminho", "Estou a caminho"], a_caminho: ["no_local", "Cheguei no local"],
  no_local: ["em_atendimento", "Iniciar atendimento"], em_atendimento: ["concluido", "Finalizar atendimento"],
};

export const Route = createFileRoute("/_authenticated/mecanico")({
  head: () => ({
    meta: [
      { title: "Painel do mecânico | Kinho Mecânica" },
      { name: "description", content: "Chamados, rotas e laudos do mecânico Kinho Mecânica." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel do mecânico | Kinho Mecânica" },
      { property: "og:description", content: "Chamados, rotas e laudos do mecânico Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { isAdmin } = useSession();
  const alert = useCallAlert();
  const seenOffers = useRef<Set<string> | null>(null);
  const [mech, setMech] = useState<Mech | null | undefined>(undefined);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { setMech(null); return; }
    await supabase.rpc("claim_my_mechanic");
    const { data: m } = await supabase.from("mechanics").select("*").eq("user_id", u.user.id).maybeSingle();
    setMech(m);
    if (!m) return;
    const activationKey = `kinho-panel-active-${m.id}`;
    if (m.status_cadastro === "aprovado" && sessionStorage.getItem(activationKey) !== "1") {
      sessionStorage.setItem(activationKey, "1");
      window.__lovableEvents?.track?.("project.mechanic_panel_activated", {});
    }
    const [o, a, v] = await Promise.all([
      supabase.from("dispatch_offers").select("*").eq("mechanic_id", m.id).eq("status", "pendente").gt("expires_at", new Date().toISOString()),
      supabase.from("orders").select("*").eq("mechanic_id", m.id).order("created_at", { ascending: false }).limit(30),
      supabase.from("technical_visits").select("*").eq("mechanic_id", m.id).order("created_at", { ascending: false }).limit(30),
    ]);
    if (o.data) {
      const incoming = new Set(o.data.map((offer) => offer.id));
      if (seenOffers.current && o.data.some((offer) => !seenOffers.current?.has(offer.id))) { toast("Novo chamado disponível!"); alert.play(); }
      seenOffers.current = incoming;
      setOffers(o.data);
    }
    setOrders(a.data ?? []); setVisits(v.data ?? []);
  }, [alert.play]);
  useEffect(() => {
    load();
    const t = setInterval(load, 15_000);
    const channel = supabase
      .channel(`mecanico-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dispatch_offers" }, () => load())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => { clearInterval(t); supabase.removeChannel(channel); };
  }, [load]);

  if (mech === undefined) return <main className="p-6">Carregando…</main>;
  if (!mech) return <Register onDone={load} />;
  if (mech.status_cadastro !== "aprovado") return (
    <main><PageHeader title="Painel do mecânico" /><p className="px-4 text-sm">Seu cadastro está <b>{mech.status_cadastro}</b>. Aguarde a aprovação da equipe Kinho.</p></main>
  );

  async function setAvail(s: Mech["status_disponibilidade"]) {
    const pos = await new Promise<GeolocationPosition | null>((r) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(r, () => r(null), { timeout: 5000 }) : r(null));
    const { error } = await supabase.rpc("set_my_availability", { _status: s, _lat: pos?.coords.latitude, _lng: pos?.coords.longitude });
    if (error) toast.error("Não foi possível mudar"); else load();
  }
  async function respond(id: string, accept: boolean) {
    const { data, error } = await supabase.rpc("respond_offer", { _offer_id: id, _accept: accept });
    if (error) toast.error(error.message); else toast(String(data ?? "ok")); load();
  }
  async function advance(o: Order) {
    const n = nextOrderStep(o.status, o.modalidade); if (!n) return;
    const { error } = await supabase.from("orders").update({ status: n[0], ...(n[0] === "concluido" ? { concluido_em: new Date().toISOString() } : {}) }).eq("id", o.id);
    if (error) toast.error("Erro ao atualizar"); else load();
  }

  async function markPaid(o: Order) {
    if (!confirm(`Confirmar que recebeu ${formatBRL(o.total)} do cliente?`)) return;
    const { error } = await supabase.from("orders").update({ status_pagamento: "pago" }).eq("id", o.id);
    if (error) toast.error("Não foi possível confirmar"); else { toast.success("Pagamento confirmado"); load(); }
  }

  const active = orders.filter((o) => NEXT[o.status]);
  return (
    <main className="pb-8">
      <PageHeader title={"Olá, " + mech.nome.split(" ")[0]} subtitle={"Nota " + Number(mech.rating_avg).toFixed(1) + " · " + mech.rating_count + " avaliações"} />
      <div className="space-y-5 px-4 text-sm">
        {alert.control}
        <div className="grid grid-cols-3 gap-2">
          {(["online", "ocupado", "offline"] as const).map((s) => (
            <Button key={s} variant={mech.status_disponibilidade === s ? "default" : "outline"} onClick={() => setAvail(s)} className="capitalize">{s}</Button>
          ))}
        </div>
        {isAdmin && <Link to="/admin" className="block font-bold text-primary underline">Faturamento e gestão (Admin)</Link>}
        <MechanicAgenda orders={orders} visits={visits} />
        <section className="space-y-2"><h2 className="text-lg">Novos chamados</h2>
          {offers.length === 0 && <p className="text-muted-foreground">Nenhum chamado no momento.</p>}
          {offers.map((of) => (
            <div key={of.id} className="rounded-2xl border border-primary bg-surface p-4">
              <p className="font-bold">Chamado a {of.distancia_km ? Number(of.distancia_km).toFixed(1) + " km" : "distância desconhecida"}</p>
              <p className="text-muted-foreground">Expira {formatDateTime(of.expires_at)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => respond(of.id, false)}>Recusar</Button><Button onClick={() => respond(of.id, true)}>Aceitar</Button></div>
            </div>
          ))}
        </section>
        <section className="space-y-2"><h2 className="text-lg">Em andamento</h2>
          {active.length === 0 && <p className="text-muted-foreground">Nada em andamento.</p>}
          {active.map((o) => <OrderCard key={o.id} o={o} onAdvance={() => advance(o)} onPaid={() => markPaid(o)} />)}
        </section>
        <section className="space-y-2"><h2 className="text-lg">Visitas técnicas</h2>
          {visits.length === 0 && <p className="text-muted-foreground">Nenhuma visita atribuída.</p>}
          {visits.map((v) => <VisitEditor key={v.id} v={v} onSaved={load} />)}
        </section>
        <section className="space-y-2"><h2 className="text-lg">Histórico</h2>
          {orders.filter((o) => !NEXT[o.status]).map((o) => (
            <div key={o.id} className="flex justify-between rounded-xl border border-border bg-surface px-3 py-2"><span>#{o.numero} · {o.status}</span>{canSeeRevenue(isAdmin) && <span>{formatBRL(o.total)}</span>}<OrderDocument orderId={o.id} /></div>
          ))}
        </section>
      </div>
    </main>
  );
}

function OrderCard({ o, onAdvance, onPaid }: { o: Order; onAdvance: () => void; onPaid: () => void }) {
  const v = o.veiculo as Record<string, string>;
  const tel = o.customer_telefone.replace(/\D/g, "");
  return (
    <div className="space-y-2 rounded-2xl border border-border bg-surface p-4">
      <p className="font-bold">#{o.numero} · {o.customer_nome} · {formatBRL(o.total)}</p>
      <p className="font-semibold text-primary">{o.modalidade === "retirada" ? "Retirada na oficina" : "Entrega / atendimento no local"}</p>
      <p>{v.marca} {v.modelo} {v.placa}</p>
      <p className="text-muted-foreground">{o.endereco} {o.referencia && "· " + o.referencia}</p>
      {o.descricao_problema && <p>{o.descricao_problema}</p>}
      <OrderPhotos orderId={o.id} count={o.fotos.length} />
      <AiSummary orderId={o.id} initial={o.ai_resumo} hasProblem={!!o.descricao_problema || o.fotos.length > 0} />
      <p>Pagamento: {PAYMENT_LABEL[o.forma_pagamento]} ({o.status_pagamento})</p>
      <NavigationLinks location={o} />
      <div className="flex gap-2">
        <a className="tap rounded-xl border border-border py-2 text-center" href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer">WhatsApp</a>
      </div>
      {o.status_pagamento !== "pago" && <Button variant="outline" className="w-full" onClick={onPaid}>Recebi o pagamento</Button>}
      <OrderDocument orderId={o.id} />
      <Button className="w-full" onClick={onAdvance}>{nextOrderStep(o.status, o.modalidade)?.[1]}</Button>
    </div>
  );
}

function VisitEditor({ v, onSaved }: { v: Visit; onSaved: () => void }) {
  const [laudo, setLaudo] = useState(v.laudo ?? "");
  const [itens, setItens] = useState<{ descricao: string; valor: number }[]>((v.orcamento as { descricao: string; valor: number }[]) ?? []);
  const total = itens.reduce((s, i) => s + (Number(i.valor) || 0), 0);
  const veic = v.veiculo as Record<string, string>;
  async function save(enviar: boolean) {
    const { error } = await supabase.from("technical_visits").update({
      laudo, orcamento: itens.filter((i) => i.descricao), orcamento_total: total,
      status: enviar ? "orcamento_enviado" : v.status === "agendada" || v.status === "em_triagem" || v.status === "recebida" ? "visita_realizada" : v.status,
    }).eq("id", v.id);
    if (error) toast.error("Erro ao salvar"); else { toast.success(enviar ? "Orçamento enviado ao cliente" : "Salvo"); onSaved(); }
  }
  const editable = !["aprovado", "recusado", "cancelada", "em_execucao"].includes(v.status);
  return (
    <details className="rounded-2xl border border-border bg-surface p-4">
      <summary className="cursor-pointer font-bold">{v.protocolo} · {v.customer_nome} · {v.status}</summary>
      <div className="mt-3 space-y-2">
        <p>{veic.marca} {veic.modelo} · {v.endereco}</p>
        <p className="text-muted-foreground">{v.sintomas.join(", ")} — {v.descricao}</p>
        <Textarea disabled={!editable} placeholder="Laudo técnico: diagnóstico encontrado" value={laudo} onChange={(e) => setLaudo(e.target.value)} />
        {itens.map((i, k) => (
          <div key={k} className="flex gap-2">
            <Input disabled={!editable} placeholder="Peça ou serviço" value={i.descricao} onChange={(e) => setItens(itens.map((x, j) => j === k ? { ...x, descricao: e.target.value } : x))} />
            <Input disabled={!editable} type="number" step="0.01" className="w-28" value={i.valor} onChange={(e) => setItens(itens.map((x, j) => j === k ? { ...x, valor: Number(e.target.value) } : x))} />
          </div>
        ))}
        {editable && <Button variant="outline" size="sm" onClick={() => setItens([...itens, { descricao: "", valor: 0 }])}>+ Item</Button>}
        <p className="font-bold">Total: {formatBRL(total)}</p>
        {editable && <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => save(false)}>Salvar</Button><Button disabled={!laudo || total <= 0} onClick={() => save(true)}>Enviar orçamento</Button></div>}
      </div>
    </details>
  );
}

function Register({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ nome: "", telefone: "", regiao: "", equipamento: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { toast.error("Entre na sua conta para cadastrar."); return; }
    const { error } = await supabase.from("mechanics").insert({ ...f, user_id: u.user.id, email: u.user.email, status_cadastro: "pendente" });
    if (error) toast.error("Não foi possível enviar o cadastro"); else { window.__lovableEvents?.track?.("project.mechanic_registered", { source: "self" }); toast.success("Cadastro enviado para aprovação"); onDone(); }
  }
  return (
    <main><PageHeader title="Seja mecânico parceiro" />
      <form onSubmit={submit} className="space-y-2 px-4">
        <Input required placeholder="Nome completo" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        <Input required placeholder="WhatsApp" value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} />
        <Input placeholder="Região de atendimento" value={f.regiao} onChange={(e) => setF({ ...f, regiao: e.target.value })} />
        <Input placeholder="Equipamentos (ex.: booster, scanner)" value={f.equipamento} onChange={(e) => setF({ ...f, equipamento: e.target.value })} />
        <Button type="submit" className="w-full">Enviar cadastro</Button>
      </form>
    </main>
  );
}
