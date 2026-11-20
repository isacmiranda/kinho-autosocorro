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
import { AdminCatalog } from "@/features/admin/AdminCatalog";
import { AdminVisits } from "@/features/admin/AdminVisits";
import { AdminPrivacy } from "@/features/admin/AdminPrivacy";
import { AdminSettings } from "@/features/admin/AdminSettings";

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
  const [orders, setOrders] = useState<Order[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState("chamados");

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 62 * 86_400_000).toISOString();
    const [o, m, v, r] = await Promise.all([
      supabase.from("orders").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
      supabase.from("mechanics").select("*").order("nome"),
      supabase.from("technical_visits").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("data_requests").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    if (o.error || m.error) toast.error("Não foi possível carregar todos os dados");
    setOrders(o.data ?? []); setMechanics(m.data ?? []); setVisits(v.data ?? []); setRequests(r.data ?? []);
    setReady(true);
  }, []);

  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    load();
    const channel = supabase
      .channel(`admin-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (p) => {
        const n = (p.new as Order).numero;
        toast(`Novo chamado ${orderNumber(n)}`);
        loadRef.current();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (p) => {
        const row = p.new as Order;
        if (row.status === "fila_admin") toast.warning(`Chamado ${orderNumber(row.numero)} sem mecânico — atribua manualmente`);
        loadRef.current();
      })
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
        <section aria-label="Resumo" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Stat label="Faturamento hoje" value={formatBRL(m.faturamentoHoje)} hint={`Mês: ${formatBRL(m.faturamentoMes)}`} />
          <Stat label="Chamados hoje" value={m.chamadosHoje} hint={`${m.concluidosHoje} concluídos`} />
          <Stat label="Em andamento" value={m.ativos} hint={`${online} mecânicos online`} />
          <Stat label="Tempo até aceite" value={m.tempoMedioAceiteMin === null ? "—" : `${m.tempoMedioAceiteMin} min`} hint="Média dos últimos 60 dias" />
        </section>
        {m.fila > 0 && (
          <button onClick={() => setTab("chamados")} className="tap w-full rounded-2xl border border-primary bg-surface p-4 text-left text-sm font-bold">
            {m.fila} chamado(s) sem mecânico aguardando atribuição manual
          </button>
        )}
        {!ready ? <p className="text-sm text-muted-foreground">Carregando…</p> : (
          <Tabs value={tab} onValueChange={setTab}>
            <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
              <TabsList className="w-max">
                <TabsTrigger value="chamados">Chamados</TabsTrigger>
                <TabsTrigger value="mecanicos">Mecânicos{pendMech ? ` (${pendMech})` : ""}</TabsTrigger>
                <TabsTrigger value="visitas">Visitas{newVisits ? ` (${newVisits})` : ""}</TabsTrigger>
                <TabsTrigger value="catalogo">Preços</TabsTrigger>
                <TabsTrigger value="lgpd">LGPD{openReq ? ` (${openReq})` : ""}</TabsTrigger>
                <TabsTrigger value="config">Configurações</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="chamados" className="mt-4"><AdminOrders orders={orders} mechanics={mechanics} onChange={load} /></TabsContent>
            <TabsContent value="mecanicos" className="mt-4"><AdminMechanics mechanics={mechanics} onChange={load} /></TabsContent>
            <TabsContent value="visitas" className="mt-4"><AdminVisits visits={visits} mechanics={mechanics} onChange={load} /></TabsContent>
            <TabsContent value="catalogo" className="mt-4"><AdminCatalog /></TabsContent>
            <TabsContent value="lgpd" className="mt-4"><AdminPrivacy requests={requests} onChange={load} /></TabsContent>
            <TabsContent value="config" className="mt-4"><AdminSettings /></TabsContent>
          </Tabs>
        )}
      </div>
    </main>
  );
}
