import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Privacidade | Kinho Mecânica" },
      { name: "description", content: "Como a Kinho Mecânica trata seus dados pessoais (LGPD)." },
      { property: "og:title", content: "Privacidade | Kinho Mecânica" },
      { property: "og:description", content: "Como a Kinho Mecânica trata seus dados pessoais (LGPD)." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <main>
      <PageHeader title="Privacidade" />
      <div className="space-y-3 px-4 text-sm text-muted-foreground"><p>Usamos nome, telefone, veículo e localização apenas para realizar o atendimento. Localização e fotos são apagadas após 90 dias. Você pode pedir acesso, correção ou exclusão dos seus dados pelo WhatsApp.</p></div>
    </main>
  );
}
