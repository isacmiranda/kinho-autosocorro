import { createFileRoute } from "@tanstack/react-router";
import { LegalDoc, LegalSection } from "@/components/app/LegalDoc";
import { settingsQuery } from "@/features/catalog/queries";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso | Kinho Mecânica" },
      { name: "description", content: "Condições para pedir socorro, visita técnica e pagar pelo app Kinho Mecânica." },
      { property: "og:title", content: "Termos de uso | Kinho Mecânica" },
      { property: "og:description", content: "Condições para pedir socorro, visita técnica e pagar pelo app Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Page,
});

function Page() {
  return (
    <LegalDoc title="Termos de uso" updated="21/11/2026">
      <p>Ao usar o app você concorda com as condições abaixo.</p>
      <LegalSection title="O serviço">
        <p>O app permite pedir socorro de bateria e outros serviços no local, agendar visita técnica e acompanhar o mecânico até a chegada. O atendimento depende de profissionais disponíveis na sua região.</p>
      </LegalSection>
      <LegalSection title="Preços">
        <p>Os valores mostrados no app são estimativas. A taxa de locomoção aparece antes de você enviar o pedido. O valor final é confirmado pelo profissional no local, antes de iniciar o serviço.</p>
      </LegalSection>
      <LegalSection title="Pagamento">
        <p>O pagamento é feito por Pix para a conta mostrada no pedido. O serviço é considerado pago depois que a equipe confirma o recebimento.</p>
      </LegalSection>
      <LegalSection title="Cancelamento">
        <p>Você pode cancelar o pedido pelo app antes do mecânico sair. Depois que ele já estiver a caminho, a taxa de locomoção pode ser cobrada.</p>
      </LegalSection>
      <LegalSection title="Garantia">
        <p>Baterias e peças seguem a garantia do fabricante, informada no recibo. Serviços de mão de obra têm garantia de 90 dias, conforme o Código de Defesa do Consumidor.</p>
      </LegalSection>
      <LegalSection title="Suas responsabilidades">
        <p>Informe dados corretos, esteja em local seguro e acessível, e acompanhe o atendimento pelo telefone informado.</p>
      </LegalSection>
    </LegalDoc>
  );
}
