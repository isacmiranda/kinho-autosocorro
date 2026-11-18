import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookies | Kinho Mecânica" },
      { name: "description", content: "Como a Kinho Mecânica usa cookies e armazenamento local." },
      { property: "og:title", content: "Cookies | Kinho Mecânica" },
      { property: "og:description", content: "Como a Kinho Mecânica usa cookies e armazenamento local." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <main>
      <PageHeader title="Cookies" />
      <div className="space-y-3 px-4 text-sm text-muted-foreground"><p>Usamos apenas armazenamento essencial no seu aparelho para lembrar seus pedidos e preferências.</p></div>
    </main>
  );
}
