import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createVisitFn } from "@/features/visits/visits.functions";
import { getSavedCustomer } from "@/lib/local-store";

const SINTOMAS = ["Não liga", "Barulho estranho", "Luz no painel", "Superaquecendo", "Fumaça", "Vazamento", "Falhando", "Freio ruim", "Elétrica", "Outro"];
const JANELAS = ["Hoje · manhã", "Hoje · tarde", "Amanhã · manhã", "Amanhã · tarde", "Combinar pelo WhatsApp"];

export const Route = createFileRoute("/visita")({
  head: () => ({
    meta: [
      { title: "Visita técnica | Kinho Mecânica" },
      { name: "description", content: "Agende uma visita técnica: o mecânico avalia seu carro e envia laudo e orçamento pelo app." },
      { property: "og:title", content: "Visita técnica | Kinho Mecânica" },
      { property: "og:description", content: "Agende uma visita técnica: o mecânico avalia seu carro e envia laudo e orçamento pelo app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const create = useServerFn(createVisitFn);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ nome: "", telefone: "", marca: "", modelo: "", ano: "", placa: "", sintomas: [] as string[], descricao: "", pode_rodar: "nao_sei" as "sim" | "nao" | "nao_sei", endereco: "", janela: "", consentimento: false });
  useEffect(() => { const c = getSavedCustomer(); if (c) setF((p) => ({ ...p, ...c })); }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const chip = (on: boolean) => "tap min-h-10 rounded-full border px-3 text-sm " + (on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await create({ data: { ...f, consentimento: f.consentimento as true } });
      toast.success("Visita solicitada! Protocolo " + r.protocolo);
      navigate({ to: "/visita/$token", params: { token: r.token } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro";
      toast.error(msg.startsWith("[") ? "Confira os campos do formulário" : msg);
    }
    setBusy(false);
  }

  return (
    <main className="pb-8">
      <PageHeader title="Visita técnica" subtitle="Diagnóstico + orçamento sem compromisso" />
      <form onSubmit={submit} className="space-y-5 px-4">
        <section className="space-y-2"><h2 className="text-lg">Você</h2>
          <Input required placeholder="Nome" value={f.nome} onChange={set("nome")} />
          <Input required inputMode="tel" placeholder="WhatsApp" value={f.telefone} onChange={set("telefone")} />
        </section>
        <section className="grid grid-cols-2 gap-2"><h2 className="col-span-2 text-lg">Veículo</h2>
          <Input required placeholder="Marca" value={f.marca} onChange={set("marca")} />
          <Input required placeholder="Modelo" value={f.modelo} onChange={set("modelo")} />
          <Input placeholder="Ano" maxLength={4} value={f.ano} onChange={set("ano")} />
          <Input placeholder="Placa" maxLength={8} value={f.placa} onChange={set("placa")} />
        </section>
        <section className="space-y-2"><h2 className="text-lg">O que está acontecendo?</h2>
          <div className="flex flex-wrap gap-2">
            {SINTOMAS.map((s) => <button type="button" key={s} className={chip(f.sintomas.includes(s))} aria-pressed={f.sintomas.includes(s)}
              onClick={() => setF({ ...f, sintomas: f.sintomas.includes(s) ? f.sintomas.filter((x) => x !== s) : [...f.sintomas, s] })}>{s}</button>)}
          </div>
          <Textarea required placeholder="Descreva o problema: quando começou, com que frequência..." value={f.descricao} onChange={set("descricao")} />
          <p className="text-sm font-semibold">O carro consegue rodar?</p>
          <div className="flex gap-2">{([["sim", "Sim"], ["nao", "Não"], ["nao_sei", "Não sei"]] as const).map(([v, l]) =>
            <button type="button" key={v} className={chip(f.pode_rodar === v)} onClick={() => setF({ ...f, pode_rodar: v })}>{l}</button>)}</div>
        </section>
        <section className="space-y-2"><h2 className="text-lg">Onde e quando</h2>
          <Input required placeholder="Endereço completo" value={f.endereco} onChange={set("endereco")} />
          <div className="flex flex-wrap gap-2">{JANELAS.map((j) => <button type="button" key={j} className={chip(f.janela === j)} onClick={() => setF({ ...f, janela: j })}>{j}</button>)}</div>
        </section>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={f.consentimento} onChange={(e) => setF({ ...f, consentimento: e.target.checked })} />
          Li e aceito a política de privacidade e autorizo o uso dos meus dados para este atendimento.
        </label>
        <Button type="submit" className="w-full" size="lg" disabled={busy || !f.consentimento || !f.janela}>Solicitar visita</Button>
      </form>
    </main>
  );
}
