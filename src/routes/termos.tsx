import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso | Kinho Mecânica" },
      { name: "description", content: "Condições de uso do app Kinho Mecânica." },
      { property: "og:title", content: "Termos de uso | Kinho Mecânica" },
      { property: "og:description", content: "Condições de uso do app Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <main>
      <PageHeader title="Termos de uso" />
      <div className="space-y-3 px-4 text-sm text-muted-foreground"><p>Os valores exibidos são estimativas; o valor final é confirmado pelo profissional no local. A taxa de locomoção é informada antes do envio do pedido.</p></div>
    </main>
  );
}
