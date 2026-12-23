import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
const sections = [
  ["Para clientes", [
    ["1. Escolher produto ou serviço", "Abra Catálogo, selecione os itens e confira descrição, foto e valor. Itens sob orçamento precisam de avaliação da equipe."],
    ["2. Retirar ou receber atendimento", "Em Fazer pedido, escolha Retirada na oficina (sem frete) ou Entrega / atendimento no local. Na entrega, o app soma a taxa definida pela oficina. Confira o endereço e o total antes de enviar."],
    ["3. Pagar e acompanhar", "Escolha Pix, cartão na maquininha ou dinheiro no local. Informe o troco quando necessário. Guarde o link do pedido para acompanhar as etapas, enviar comprovante e consultar o recibo."],
    ["4. Agendar uma visita", "Use Agendar visita técnica, conte os sintomas e escolha a janela desejada. A equipe confirma o horário e envia o laudo e o orçamento para sua aprovação."],
  ]],
  ["Para mecânicos", [
    ["1. Entrar na conta", "Use o mesmo e-mail cadastrado pelo Admin. Se ele criou uma senha inicial, confirme o e-mail enviado antes de entrar. Você também pode entrar com Google. Cadastros independentes aguardam aprovação."],
    ["2. Conferir a agenda", "Na Agenda do mecânico, confira serviços com horário marcado. As visitas mostram a janela solicitada pelo cliente; confirme a data por WhatsApp. Use os atalhos de rota e contato."],
    ["3. Atender o chamado", "Fique online para receber ofertas, aceite o chamado e atualize as etapas. Entrega: a caminho, no local, em atendimento e finalizado. Na retirada, inicie o atendimento na oficina. Confirme pagamento somente depois de receber."],
    ["4. Assinar e baixar a OS", "No chamado, abra OS: assinar e baixar. Cliente e mecânico assinam na tela; confirme a autorização e salve. Prepare os arquivos, depois escolha Baixar PDF ou Baixar JPEG. Uma OS longa pode ter várias imagens. Sem assinatura, as linhas ficam em branco."],
  ]],
  ["Para administradores", [
    ["Catálogo e cobrança", "Na aba Cobrança, cadastre e edite produtos e serviços, nomes, descrições, preços, fotos e disponibilidade. Consulte a receita dos chamados pagos por mecânico. O faturamento geral é exclusivo de administradores."],
    ["Equipe e acessos", "Em Mecânicos, cadastre o profissional com e-mail real, aprove, pause ou reative. Criar acesso com senha define uma senha inicial para uma nova conta; o profissional confirma o e-mail. Contas existentes usam Esqueci a senha. Tornar admin libera gestão e faturamento para profissionais de confiança."],
    ["Pedidos", "Em Chamados, crie, edite e atribua atendimentos. Confira a modalidade, endereço, pagamento e valores. O administrador principal não pode remover o próprio acesso."],
  ]],
  ["Senhas e segurança", [
    ["Esqueci a senha", "Na tela Entrar, clique em Esqueci a senha e informe seu e-mail. Confira a caixa de entrada e o spam, abra o link e defina a nova senha. Se o link expirou, solicite outro. Essa opção vale para clientes, mecânicos e administradores."],
    ["Alterar senha", "Em Conta, use Alterar senha, informe a senha atual e confirme a nova. Quem entra pelo Google e ainda não tem senha pode usar a recuperação por e-mail para definir uma."],
  ]],
] as const;
export const Route = createFileRoute("/guia")({ head: () => ({ meta: [
  { title: "Como usar o app | Kinho Mecânica" }, { name: "description", content: "Guia de pedidos, pagamentos, agenda, senhas e ordens de serviço para clientes e equipe." },
  { property: "og:title", content: "Como usar o app | Kinho Mecânica" }, { property: "og:description", content: "Passo a passo para clientes, mecânicos e administradores." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: Guide });
function Guide() { return <main className="pb-8"><PageHeader title="Como usar o app" subtitle="Seu guia da Kinho Mecânica" /><div className="space-y-6 px-4">
  <p className="text-sm text-muted-foreground">Consulte este guia sempre que precisar. Ele também está disponível em Conta.</p>
  {sections.map(([title, steps]) => <section key={title} className="space-y-3"><h2 className="text-xl text-primary">{title}</h2>{steps.map(([heading, text]) => <details key={heading} className="rounded-2xl border border-border bg-surface p-4"><summary className="cursor-pointer font-semibold">{heading}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p></details>)}</section>)}
  <Link to="/conta" className="block text-center font-bold text-primary underline">Voltar para Conta</Link>
</div></main>; }
