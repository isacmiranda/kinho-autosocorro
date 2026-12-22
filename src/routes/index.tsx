import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  BatteryCharging,
  Bell,
  CalendarClock,
  Car,
  ChevronRight,
  CreditCard,
  Fuel,
  MessageCircle,
  ShieldCheck,
  Siren,
  Trash2,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { TopTabs } from "@/components/app/TopTabs";
import { WhatsAppFab } from "@/components/app/WhatsAppFab";
import { ServiceCard } from "@/components/app/ServiceCard";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { availableQuery, catalogQuery, settingsQuery } from "@/features/catalog/queries";
import { getOrderFn } from "@/features/orders/orders.functions";
import { STATUS_LABEL } from "@/features/orders/types";
import { formatBRL, orderNumber, whatsappLink } from "@/lib/format";
import {
  getLocalOrders,
  getSavedCustomer,
  getSavedVehicles,
  removeVehicle,
  type LocalOrderRef,
  type SavedVehicle,
} from "@/lib/local-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kinho Mecânica | Bateria e serviços automotivos" },
      { name: "description", content: "Atendimento automotivo especializado, entrega no local ou retirada na oficina, com acompanhamento do pedido e pagamento por Pix ou no local." },
      { property: "og:title", content: "Kinho Mecânica | Atendimento automotivo especializado" },
      { property: "og:description", content: "Bateria arriou? Peça socorro agora e acompanhe o mecânico ao vivo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(catalogQuery), context.queryClient.ensureQueryData(settingsQuery)]),
  component: Home,
});

function Home() {
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: available, isLoading: loadingAvail } = useQuery(availableQuery);
  const [nome, setNome] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<LocalOrderRef | null>(null);
  const [vehicles, setVehicles] = useState<SavedVehicle[]>([]);

  useEffect(() => {
    setNome(getSavedCustomer()?.nome?.split(" ")[0] ?? null);
    setLastOrder(getLocalOrders()[0] ?? null);
    setVehicles(getSavedVehicles());
  }, []);

  const { data: current } = useQuery({
    queryKey: ["order", lastOrder?.token],
    queryFn: () => getOrderFn({ data: { token: lastOrder!.token } }),
    enabled: !!lastOrder,
    refetchInterval: 10_000,
  });
  const inProgress = current && !["concluido", "cancelado"].includes(current.status) ? current : null;

  const bateria = catalog.find((c) => c.slug === "socorro-bateria");
  const wa = settings.whatsapp_plantao;

  const shortcuts = [
    { label: "Bateria no local", icon: BatteryCharging, to: "/solicitar" as const, search: { categoria: "socorro-bateria" } },
    { label: "Visita técnica", icon: CalendarClock, href: whatsappLink(wa, "Olá! Quero agendar uma visita técnica para o meu veículo.") },
    { label: "Oficina", icon: Wrench, to: "/catalogo" as const, search: { categoria: "oficina" } },
    { label: "Pane seca", icon: Fuel, href: whatsappLink(wa, "Olá! Estou com pane seca e preciso de socorro.") },
    { label: "Pagamento", icon: CreditCard, to: "/pedidos" as const, search: {} },
    { label: "WhatsApp", icon: MessageCircle, href: whatsappLink(wa, "Olá! Preciso de ajuda com meu veículo.") },
  ];

  return (
    <main>
      <header className="relative overflow-hidden bg-header-glow px-4 pb-2 pt-6">
        <div className="flex items-center justify-between">
          <Logo className="h-12 w-12" />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden /> Atendimento especializado
            </span>
            <Popover>
              <PopoverTrigger asChild>
                <button aria-label="Notificações" className="tap relative flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface">
                  <Bell className="h-5 w-5" aria-hidden />
                  {inProgress && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 rounded-2xl">
                {inProgress ? (
                  <Link to="/pedido/$token" params={{ token: lastOrder!.token }} className="block text-sm">
                    <span className="font-bold">Pedido {orderNumber(inProgress.numero)}</span>
                    <span className="block text-muted-foreground">{STATUS_LABEL[inProgress.status]}</span>
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma notificação por enquanto.</p>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <h1 className="mt-6 text-[2.5rem] leading-[1.05]">
          {nome ? (
            <>
              Olá,
              <br />
              <span className="text-primary">{nome}</span>
            </>
          ) : (
            <>
              Olá! Precisa
              <br />
              de <span className="text-primary">socorro?</span>
            </>
          )}
        </h1>
        <div className="mt-6">
          <TopTabs />
        </div>
      </header>

      <section className="px-4 pt-5" aria-labelledby="sos-title">
        <div className="rounded-[20px] border border-border bg-surface p-5 shadow-card">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-primary-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> No local ou na oficina
          </span>
          <h2 id="sos-title" className="mt-3 text-2xl leading-tight">
            Socorro de bateria no local! Troca e socorro rápido
          </h2>
          <Button asChild variant="hero" size="xl" className="mt-5 h-[4.5rem] w-full text-xl">
            <Link to="/solicitar">
              <Siren className="!h-6 !w-6" aria-hidden />
              PEDIR SOCORRO AGORA
            </Link>
          </Button>
          <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <span className={`h-2.5 w-2.5 rounded-full ${available ? "bg-success" : "bg-warning"}`} aria-hidden />
            {loadingAvail ? (
              <span className="inline-block h-4 w-48 animate-pulse rounded bg-surface-elevated" />
            ) : (
              <span>
                <strong className="text-foreground">{available ?? 0}</strong>{" "}
                {available === 1 ? "profissional disponível agora" : "profissionais disponíveis agora"}
              </span>
            )}
          </p>
        </div>
      </section>

      <section className="pt-6" aria-label="Atalhos">
        <ul className="no-scrollbar flex gap-4 overflow-x-auto px-4">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            const inner = (
              <>
                <span className="flex h-16 w-16 items-center justify-center rounded-[16px] bg-surface-elevated text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-7 w-7" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="mt-2 block w-16 text-center text-xs font-semibold leading-tight">{s.label}</span>
              </>
            );
            return (
              <li key={s.label} className="shrink-0">
                {"href" in s ? (
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="group tap flex flex-col items-center">
                    {inner}
                  </a>
                ) : (
                  <Link to={s.to} search={s.search} className="group tap flex flex-col items-center">
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {inProgress && lastOrder && (
        <section className="px-4 pt-6" aria-labelledby="andamento">
          <div className="rounded-[20px] border border-primary/50 bg-surface p-5 shadow-glow">
            <div className="flex items-center justify-between">
              <h2 id="andamento" className="text-lg">Pedido em andamento</h2>
              <span className="text-xs text-muted-foreground">{orderNumber(inProgress.numero)}</span>
            </div>
            <p className="mt-2 text-sm">
              <span className="font-bold text-primary">{STATUS_LABEL[inProgress.status]}</span>
              {inProgress.mechanic && <span className="text-muted-foreground"> · {inProgress.mechanic.nome}</span>}
            </p>
            <div className="mt-4 flex items-end justify-between">
              <p className="text-2xl font-extrabold">{formatBRL(inProgress.total)}</p>
              <div className="flex gap-4 text-sm font-bold text-link">
                <Link to="/pedido/$token" params={{ token: lastOrder.token }} hash="recibo">Ver recibo</Link>
                <Link to="/pedido/$token" params={{ token: lastOrder.token }}>Ver mais</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {bateria && bateria.services.length > 0 && (
        <section className="pt-8" aria-labelledby="destaque">
          <div className="flex items-center justify-between px-4">
            <h2 id="destaque" className="text-xl">{bateria.nome}</h2>
            <Link to="/catalogo" search={{ categoria: bateria.slug }} className="flex items-center text-sm font-bold text-link">
              Ver mais <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-2">
            {bateria.services.slice(0, 4).map((s) => (
              <li key={s.id} className="w-64 shrink-0">
                <ServiceCard service={s} category={bateria} whatsapp={wa} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="px-4 pt-8" aria-labelledby="veiculos">
        <h2 id="veiculos" className="text-xl">Meus veículos</h2>
        {vehicles.length === 0 ? (
          <p className="mt-2 rounded-[20px] border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground">
            Nenhum veículo salvo. Ao pedir socorro, você pode escolher salvar o veículo neste aparelho.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {vehicles.map((v, i) => (
              <li key={`${v.placa}-${i}`} className="flex items-center gap-3 rounded-[20px] border border-border bg-surface p-4">
                <Car className="h-6 w-6 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{v.marca} {v.modelo}</p>
                  {v.placa && <p className="text-xs text-muted-foreground">{v.placa}</p>}
                </div>
                <button
                  aria-label={`Remover ${v.marca} ${v.modelo}`}
                  className="tap flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    removeVehicle(i);
                    setVehicles(getSavedVehicles());
                  }}
                >
                  <Trash2 className="h-5 w-5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="px-4 pb-6 pt-10 text-center text-xs text-muted-foreground">
        <p>{settings.nome_negocio}</p>
        <p className="mt-1">{settings.endereco}</p>
        <nav className="mt-3 flex justify-center gap-4 font-semibold" aria-label="Documentos legais">
          <Link to="/privacidade" className="hover:text-foreground">Privacidade</Link>
          <Link to="/termos" className="hover:text-foreground">Termos</Link>
          <Link to="/cookies" className="hover:text-foreground">Cookies</Link>
        </nav>
      </footer>

      <WhatsAppFab phone={wa} />
    </main>
  );
}
