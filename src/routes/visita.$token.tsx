import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { getVisitFn, respondQuoteFn } from "@/features/visits/visits.functions";
import { formatBRL, formatDateTime } from "@/lib/format";

const visitQuery = (token: string) => queryOptions({ queryKey: ["visit", token], queryFn: () => getVisitFn({ data: { token } }), refetchInterval: 20_000 });

const STATUS: Record<string, string> = {
  recebida: "Recebida", em_triagem: "Em análise", agendada: "Agendada", visita_realizada: "Visita realizada",
  orcamento_enviado: "Orçamento disponível", aprovado: "Orçamento aprovado", recusado: "Orçamento recusado",
  em_execucao: "Em execução", cancelada: "Cancelada",
};

export const Route = createFileRoute("/visita/$token")({
  head: () => ({
    meta: [
      { title: "Minha visita técnica | Kinho Mecânica" },
      { name: "description", content: "Acompanhe sua visita técnica, laudo e orçamento." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Minha visita técnica | Kinho Mecânica" },
      { property: "og:description", content: "Acompanhe sua visita técnica, laudo e orçamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(visitQuery(params.token)),
  component: Page,
  errorComponent: () => <main className="p-6">Não foi possível carregar a visita.</main>,
  notFoundComponent: () => <main className="p-6">Visita não encontrada.</main>,
});

function Page() {
  const { token } = Route.useParams();
  const { data: v } = useSuspenseQuery(visitQuery(token));
  const respond = useServerFn(respondQuoteFn);
  const qc = useQueryClient();
  if (!v) return <main><PageHeader title="Visita" /><p className="px-4">Link inválido ou expirado.</p></main>;

  async function answer(aprovar: boolean) {
    try { await respond({ data: { token, aprovar } }); toast.success(aprovar ? "Orçamento aprovado!" : "Orçamento recusado"); qc.invalidateQueries({ queryKey: ["visit", token] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); }
  }

  return (
    <main className="pb-8">
      <PageHeader title={"Visita " + v.protocolo} subtitle={STATUS[v.status] ?? v.status} />
      <div className="space-y-4 px-4 text-sm">
        <section className="rounded-2xl border border-border bg-surface p-4 space-y-1">
          <p><b>Veículo:</b> {v.veiculo.marca} {v.veiculo.modelo} {v.veiculo.placa}</p>
          <p><b>Horário:</b> {v.janelas.join(", ")}</p>
          <p><b>Endereço:</b> {v.endereco}</p>
          {v.mecanico && <p><b>Mecânico:</b> {v.mecanico}</p>}
          <p className="text-muted-foreground">Pedido em {formatDateTime(v.created_at)}</p>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="mb-2 text-lg">Laudo técnico</h2>
          <p className="whitespace-pre-wrap">{v.laudo || "O laudo aparece aqui após a visita do mecânico."}</p>
        </section>
        {v.orcamento.length > 0 && (
          <section className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="mb-2 text-lg">Orçamento</h2>
            <ul className="space-y-1">{v.orcamento.map((i, k) => <li key={k} className="flex justify-between"><span>{i.descricao}</span><span>{formatBRL(i.valor)}</span></li>)}</ul>
            <p className="mt-2 flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span><span>{formatBRL(v.orcamento_total)}</span></p>
            {v.status === "orcamento_enviado" && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => answer(false)}>Recusar</Button>
                <Button onClick={() => answer(true)}>Aprovar</Button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
