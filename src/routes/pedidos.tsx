import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/StateViews";
import { getLocalOrders, type LocalOrderRef } from "@/lib/local-store";
import { formatDateTime, orderNumber } from "@/lib/format";

export const Route = createFileRoute("/pedidos")({
  head: () => ({
    meta: [
      { title: "Meus pedidos | Kinho Mecânica" },
      { name: "description", content: "Histórico dos seus atendimentos na Kinho Mecânica." },
      { property: "og:title", content: "Meus pedidos | Kinho Mecânica" },
      { property: "og:description", content: "Histórico dos seus atendimentos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pedidos,
});

function Pedidos() {
  const [list, setList] = useState<LocalOrderRef[]>([]);
  useEffect(() => setList(getLocalOrders()), []);
  return (
    <main>
      <PageHeader title="Meus pedidos" />
      <div className="space-y-2 px-4">
        {list.length === 0 ? (
          <EmptyState title="Nenhum pedido ainda" text="Seus pedidos feitos neste aparelho aparecem aqui." />
        ) : (
          list.map((o) => (
            <Link key={o.token} to="/pedido/$token" params={{ token: o.token }} className="tap block rounded-2xl border border-border bg-surface p-4">
              <p className="font-bold">Pedido {orderNumber(o.numero)}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</p>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
