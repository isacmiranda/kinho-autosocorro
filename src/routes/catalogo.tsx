import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { TopTabs } from "@/components/app/TopTabs";
import { ServiceCard } from "@/components/app/ServiceCard";
import { EmptyState, ErrorState } from "@/components/app/StateViews";
import { Input } from "@/components/ui/input";
import { catalogQuery, settingsQuery } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

type CatalogSearch = { categoria?: string };

export const Route = createFileRoute("/catalogo")({
  validateSearch: (s: Record<string, unknown>): CatalogSearch => ({
    categoria: typeof s.categoria === "string" ? s.categoria : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Catálogo | Kinho Mecânica" },
      { name: "description", content: "Baterias Moura, carga de bateria no local, acessórios e serviços de oficina sob orçamento." },
      { property: "og:title", content: "Catálogo Kinho Mecânica" },
      { property: "og:description", content: "Baterias, carga no local, acessórios e serviços de oficina." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(catalogQuery), context.queryClient.ensureQueryData(settingsQuery)]),
  errorComponent: ({ reset }) => (
    <div className="p-4">
      <ErrorState text="Não foi possível carregar o catálogo." onRetry={reset} />
    </div>
  ),
  component: Catalogo,
});

function Catalogo() {
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { categoria } = Route.useSearch();
  const navigate = useNavigate({ from: "/catalogo" });
  const [q, setQ] = useState("");

  const visible = catalog.filter((c) => c.services.length > 0);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return visible
      .filter((c) => !categoria || c.slug === categoria)
      .map((c) => ({
        ...c,
        services: c.services.filter(
          (s) => !term || s.nome.toLowerCase().includes(term) || (s.descricao ?? "").toLowerCase().includes(term),
        ),
      }))
      .filter((c) => c.services.length > 0);
  }, [visible, categoria, q]);

  return (
    <main>
      <PageHeader title="Catálogo" subtitle="Produtos e serviços" back={false}>
        <TopTabs />
      </PageHeader>
      <div className="px-4">
        <label className="relative block">
          <span className="sr-only">Buscar no catálogo</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar bateria, terminal, palheta..."
            className="h-12 rounded-xl border-border bg-surface pl-12 text-base"
          />
        </label>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filtrar por categoria">
          {[{ slug: undefined, nome: "Todos" }, ...visible].map((c) => {
            const active = categoria === c.slug;
            return (
              <button
                key={c.nome}
                onClick={() => navigate({ search: { categoria: c.slug } })}
                aria-pressed={active}
                className={cn(
                  "tap min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted-foreground hover:text-foreground",
                )}
              >
                {c.nome}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="Nada encontrado" text="Tente outro termo ou fale com a gente no WhatsApp." />
          </div>
        ) : (
          filtered.map((c) => (
            <section key={c.id} className="mt-6" aria-labelledby={`cat-${c.slug}`}>
              <h2 id={`cat-${c.slug}`} className="text-xl">{c.nome}</h2>
              {c.descricao && <p className="text-sm text-muted-foreground">{c.descricao}</p>}
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {c.services.map((s) => (
                  <li key={s.id}>
                    <ServiceCard service={s} category={c} whatsapp={settings.whatsapp_plantao} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
