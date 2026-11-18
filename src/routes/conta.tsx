import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Conta | Kinho Mecânica" },
      { name: "description", content: "Seus dados salvos no app Kinho Mecânica." },
      { property: "og:title", content: "Conta | Kinho Mecânica" },
      { property: "og:description", content: "Seus dados salvos no app Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <main>
      <PageHeader title="Conta" />
      <div className="space-y-3 px-4 text-sm text-muted-foreground"><p>Área da conta em construção.</p></div>
    </main>
  );
}
