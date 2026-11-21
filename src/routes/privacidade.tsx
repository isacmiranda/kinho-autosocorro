import { createFileRoute } from "@tanstack/react-router";
import { LegalDoc, LegalSection } from "@/components/app/LegalDoc";
import { settingsQuery } from "@/features/catalog/queries";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Privacidade | Kinho Mecânica" },
      { name: "description", content: "Como a Kinho Mecânica coleta, usa e protege seus dados pessoais, conforme a LGPD." },
      { property: "og:title", content: "Privacidade | Kinho Mecânica" },
      { property: "og:description", content: "Como a Kinho Mecânica coleta, usa e protege seus dados pessoais, conforme a LGPD." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Page,
});

function Page() {
  return (
    <LegalDoc title="Privacidade" updated="21/11/2026">
      <p>Esta política explica quais dados usamos para atender seu pedido de socorro e quais são seus direitos pela Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <LegalSection title="Dados que coletamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Nome e telefone, para falar com você durante o atendimento.</li>
          <li>Marca, modelo e placa do veículo, para levar a peça certa.</li>
          <li>Localização no momento do pedido, para o mecânico chegar até você.</li>
          <li>Fotos do veículo e comprovantes de Pix que você enviar.</li>
          <li>Avaliação do atendimento, se você escolher avaliar.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Para que usamos">
        <p>Somente para realizar o serviço pedido, enviar o profissional, emitir o recibo, confirmar o pagamento e cumprir obrigações legais. Não vendemos seus dados e não enviamos propaganda.</p>
      </LegalSection>
      <LegalSection title="Com quem compartilhamos">
        <p>Apenas com o mecânico que vai atender o seu pedido, que vê seu nome, telefone, veículo e localização enquanto o atendimento estiver aberto.</p>
      </LegalSection>
      <LegalSection title="Por quanto tempo guardamos">
        <p>Localização e fotos são apagadas automaticamente após 90 dias. Os dados do pedido e do recibo ficam guardados pelo prazo exigido pela legislação fiscal.</p>
      </LegalSection>
      <LegalSection title="Seus direitos">
        <p>Você pode pedir a qualquer momento: confirmação e cópia dos seus dados, correção, exclusão, ou retirar o consentimento. Respondemos em até 15 dias.</p>
      </LegalSection>
    </LegalDoc>
  );
}
