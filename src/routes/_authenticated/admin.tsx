import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { formatBRL, orderNumber } from "@/lib/format";
import { computeMetrics } from "@/features/admin/metrics";
import { Stat, type DataRequest, type Mechanic, type Order, type Visit } from "@/features/admin/shared";
import { AdminOrders } from "@/features/admin/AdminOrders";
import { AdminMechanics } from "@/features/admin/AdminMechanics";
import { AdminVisits } from "@/features/admin/AdminVisits";
import { AdminPrivacy } from "@/features/admin/AdminPrivacy";
import { AdminSettings } from "@/features/admin/AdminSettings";
import { AdminAnalytics } from "@/features/admin/AdminAnalytics";
import { AdminBilling } from "@/features/admin/AdminBilling";
import type { CategoryLine } from "@/features/admin/operational-metrics";
import { useCallAlert } from "@/hooks/use-call-alert";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel administrativo | Kinho Mecânica" },
      { name: "description", content: "Gestão de chamados, mecânicos, preços e pagamentos da Kinho Mecânica." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel administrativo | Kinho Mecânica" },
      { property: "og:description", content: "Gestão de chamados, mecânicos, preços e pagamentos da Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { isAdmin, loading } = useSession();
  if (loading) return <main className="p-6 text-sm text-muted-foreground">Carregando…</main>;
  if (!isAdmin) {
    return (
      <main>
        <PageHeader title="Painel administrativo" />
        <div className="space-y-3 px-4 text-sm">
          <p>Esta área é exclusiva da administração da Kinho Mecânica.</p>
          <Link to="/conta" className="font-semibold text-primary underline">Voltar para a conta</Link>
        </div>
      </main>
    );
  }
  return <Dashboard />;
}

function Dashboard() {
  const alert = useCallAlert();
  const seenOrders = useRef<Map<string, string> | null>(null);
  const [lines, setLines] = useState<CategoryLine[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [adminIds, setAdminIds] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState("chamados");

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 62 * 86_400_000).toISOString();
    const [o, m, v, r, a] = await Promise.all([
      supabase.from("orders").select("*, order_items(quantidade, valor_unitario, tipo, services(service_categories(nome)))").gte("created_at", since).order("created_at", { ascending: false }).order("id").range(0, 499),
      supabase.from("mechanics").select("*").order("nome"),
      supabase.from("technical_visits").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("data_requests").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (o.error || m.error || a.error) { toast.error("Não foi possível carregar todos os dados"); return; }
    const all = [...(o.data ?? [])];
    let page = 1;
    let more = all.length === 500;
    while (more) {
      const next = await supabase.from("orders").select("*, order_items(quantidade, valor_unitario, tipo, services(service_categories(nome)))").gte("created_at", since).order("created_at", { ascending: false }).order("id").range(page * 500, page * 500 + 499);
      if (next.error) { toast.error("Não foi possível carregar as estatísticas completas"); return; }
      all.push(...(next.data ?? [])); more = next.data?.length === 500; page++;
    }
    const newCall = all.find((row) => seenOrders.current && (!seenOrders.current.has(row.id) || (row.status === "fila_admin" && seenOrders.current.get(row.id) !== "fila_admin")));
    if (newCall) { toast(newCall.status === "fila_admin" ? `Chamado ${orderNumber(newCall.numero)} sem mecânico` : `Novo chamado ${orderNumber(newCall.numero)}`); alert.play(); }
    seenOrders.current = new Map(all.map((row) => [row.id, row.status]));
    setLines(all.flatMap((row) => row.order_items.length ? row.order_items.map((item) => ({ orderId: row.id, category: item.services?.service_categories?.nome ?? (item.tipo === "locomocao" ? "Deslocamento" : item.tipo === "instalacao" ? "Instalação" : "Outros"), amount: Number(item.valor_unitario) * item.quantidade })) : [{ orderId: row.id, category: "Chamados manuais", amount: Number(row.total) }]));
    setOrders(all); setMechanics(m.data ?? []); setVisits(v.data ?? []); setRequests(r.data ?? []);
    setAdminIds(new Set((a.data ?? []).map((row) => row.user_id)));
    setReady(true);
  }, [alert.play]);

  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    load();
    const channel = supabase
      .channel(`admin-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, () => loadRef.current())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => loadRef.current())
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "orders" }, () => loadRef.current())
      .on("postgres_changes", { event: "*", schema: "public", table: "mechanics" }, () => loadRef.current())
      .subscribe();
    const t = setInterval(() => loadRef.current(), 60_000);
    return () => { clearInterval(t); supabase.removeChannel(channel); };
  }, [load]);

  const m = computeMetrics(orders);
  const pendMech = mechanics.filter((x) => x.status_cadastro === "pendente").length;
  const online = mechanics.filter((x) => x.status_cadastro === "aprovado" && x.status_disponibilidade === "online").length;
  const newVisits = visits.filter((x) => x.status === "recebida").length;
  const openReq = requests.filter((x) => x.status === "aberta" || x.status === "em_andamento").length;

  return (
    <main className="pb-10">
      <PageHeader title="Painel administrativo" subtitle="Kinho Mecânica" />
      <div className="space-y-5 px-4">
        {alert.control}
        <section aria-label="Resumo" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Stat label="Faturamento hoje" value={formatBRL(m.faturamentoHoje)} hint={`Mês: ${formatBRL(m.faturamentoMes)}`} />
          <Stat label="Chamados hoje" value={m.chamadosHoje} hint={`${m.concluidosHoje} concluídos`} />
          <Stat label="Em andamento" value={m.ativos} hint={`${online} mecânicos online`} />
          <Stat label="Tempo até aceite" value={m.tempoMedioAceiteMin === null ? "—" : `${m.tempoMedioAceiteMin} min`} hint="Média dos últimos 60 dias" />
        </section>
        {m.fila > 0 && (
          <Button variant="outline" onClick={() => setTab("chamados")} className="h-auto w-full whitespace-normal border-primary py-4 text-left text-sm font-bold">
            {m.fila} chamado(s) sem mecânico aguardando atribuição manual
          </Button>
        )}
        {!ready ? <p className="text-sm text-muted-foreground">Carregando…</p> : (
          <Tabs value={tab} onValueChange={setTab}>
            <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
              <TabsList className="w-max">
                <TabsTrigger value="chamados">Chamados</TabsTrigger>
                <TabsTrigger value="mecanicos">Mecânicos{pendMech ? ` (${pendMech})` : ""}</TabsTrigger>
                <TabsTrigger value="visitas">Visitas{newVisits ? ` (${newVisits})` : ""}</TabsTrigger>
                <TabsTrigger value="catalogo">Cobrança</TabsTrigger>
                <TabsTrigger value="lgpd">LGPD{openReq ? ` (${openReq})` : ""}</TabsTrigger>
                <TabsTrigger value="config">Configurações</TabsTrigger>
                <TabsTrigger value="estatisticas">Estatísticas</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="chamados" className="mt-4"><AdminOrders orders={orders} mechanics={mechanics} onChange={load} /></TabsContent>
            <TabsContent value="mecanicos" className="mt-4"><AdminMechanics mechanics={mechanics} adminIds={adminIds} onChange={load} /></TabsContent>
            <TabsContent value="visitas" className="mt-4"><AdminVisits visits={visits} mechanics={mechanics} onChange={load} /></TabsContent>
            <TabsContent value="catalogo" className="mt-4"><AdminBilling orders={orders} mechanics={mechanics} lines={lines} /></TabsContent>
            <TabsContent value="lgpd" className="mt-4"><AdminPrivacy requests={requests} onChange={load} /></TabsContent>
            <TabsContent value="config" className="mt-4"><AdminSettings /></TabsContent>
            <TabsContent value="estatisticas" className="mt-4"><AdminAnalytics orders={orders} mechanics={mechanics} lines={lines} /></TabsContent>
          </Tabs>
        )}
      </div>
    </main>
  );
}
