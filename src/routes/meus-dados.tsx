import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createDataRequestFn } from "@/features/privacy/privacy.functions";

const TIPOS = [
  ["confirmacao", "Confirmar se vocês têm meus dados"],
  ["acesso", "Receber uma cópia dos meus dados"],
  ["correcao", "Corrigir meus dados"],
  ["exclusao", "Apagar meus dados"],
  ["anonimizacao", "Anonimizar meus dados"],
  ["portabilidade", "Levar meus dados para outra empresa"],
  ["revogacao", "Retirar meu consentimento"],
] as const;

export const Route = createFileRoute("/meus-dados")({
  head: () => ({
    meta: [
      { title: "Meus dados (LGPD) | Kinho Mecânica" },
      { name: "description", content: "Peça acesso, correção ou exclusão dos seus dados pessoais na Kinho Mecânica." },
      { property: "og:title", content: "Meus dados (LGPD) | Kinho Mecânica" },
      { property: "og:description", content: "Peça acesso, correção ou exclusão dos seus dados pessoais na Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const send = useServerFn(createDataRequestFn);
  const [f, setF] = useState({ nome: "", contato: "", tipo: "acesso" as (typeof TIPOS)[number][0], detalhes: "" });
  const [done, setDone] = useState<{ protocolo: string; prazo: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { setDone(await send({ data: f })); } catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao enviar"); }
    setBusy(false);
  }
  return (
    <main>
      <PageHeader title="Meus dados" subtitle="Seus direitos pela LGPD" />
      {done ? (
        <div className="mx-4 rounded-2xl border border-border bg-surface p-4">
          <p className="font-bold">Pedido registrado!</p>
          <p className="text-sm text-muted-foreground">Protocolo <b>{done.protocolo}</b>. Responderemos até {new Date(done.prazo + "T12:00").toLocaleDateString("pt-BR")}.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3 px-4">
          <Input required placeholder="Seu nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          <Input required placeholder="WhatsApp ou e-mail para resposta" value={f.contato} onChange={(e) => setF({ ...f, contato: e.target.value })} />
          <div className="space-y-2" role="radiogroup" aria-label="O que você deseja?">
            {TIPOS.map(([v, l]) => (
              <label key={v} className="flex min-h-11 items-center gap-3 rounded-xl border border-border bg-surface px-3 text-sm">
                <input type="radio" name="tipo" checked={f.tipo === v} onChange={() => setF({ ...f, tipo: v })} /> {l}
              </label>
            ))}
          </div>
          <Textarea placeholder="Detalhes (opcional)" value={f.detalhes} onChange={(e) => setF({ ...f, detalhes: e.target.value })} />
          <Button type="submit" className="w-full" disabled={busy}>Enviar pedido</Button>
        </form>
      )}
    </main>
  );
}
