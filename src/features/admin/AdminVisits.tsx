import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatBRL, formatDateTime, whatsappLink } from "@/lib/format";
import { Card, Pill, selectCls, type Mechanic, type Visit } from "./shared";

type VStatus = Database["public"]["Enums"]["visit_status"];
const V_LABEL: Record<VStatus, string> = {
  recebida: "Recebida", em_triagem: "Em triagem", agendada: "Agendada", visita_realizada: "Visita realizada",
  orcamento_enviado: "Orçamento enviado", aprovado: "Aprovado pelo cliente", recusado: "Recusado", em_execucao: "Em execução", cancelada: "Cancelada",
};

export function AdminVisits({ visits, mechanics, onChange }: { visits: Visit[]; mechanics: Mechanic[]; onChange: () => void }) {
  if (visits.length === 0) return <p className="text-sm text-muted-foreground">Nenhuma visita técnica ainda.</p>;
  const approved = mechanics.filter((m) => m.status_cadastro === "aprovado");
  return <div className="space-y-3">{visits.map((v) => <VisitRow key={v.id} v={v} approved={approved} onChange={onChange} />)}</div>;
}

function VisitRow({ v, approved, onChange }: { v: Visit; approved: Mechanic[]; onChange: () => void }) {
  const [mech, setMech] = useState(v.mechanic_id ?? "");
  const [valor, setValor] = useState(v.valor_visita === null ? "" : String(v.valor_visita));
  const veic = (v.veiculo ?? {}) as Record<string, string>;
  const janelas = (Array.isArray(v.janelas) ? v.janelas : []) as string[];
  const open = !["aprovado", "recusado", "cancelada", "em_execucao"].includes(v.status);

  async function update(patch: Database["public"]["Tables"]["technical_visits"]["Update"], ok: string) {
    const { error } = await supabase.from("technical_visits").update(patch).eq("id", v.id);
    if (error) toast.error("Não foi possível salvar"); else { toast.success(ok); onChange(); }
  }
  function agendar() {
    const n = valor.trim() === "" ? null : Number(valor.replace(",", "."));
    if (n !== null && (Number.isNaN(n) || n < 0)) { toast.error("Valor inválido"); return; }
    update({ mechanic_id: mech || null, valor_visita: n, status: mech && ["recebida", "em_triagem"].includes(v.status) ? "agendada" : v.status }, "Visita atualizada");
  }
  return (
    <Card className={v.status === "recebida" ? "border-primary" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{v.protocolo} · {v.customer_nome}</p>
        <Pill tone={v.status === "recebida" || v.status === "aprovado" ? "primary" : v.status === "cancelada" || v.status === "recusado" ? "danger" : "muted"}>{V_LABEL[v.status]}</Pill>
      </div>
      <p>{veic.marca} {veic.modelo} {veic.placa && `· ${veic.placa}`}</p>
      <p className="text-muted-foreground">{v.sintomas.join(", ")}{v.sintomas.length ? " — " : ""}{v.descricao}</p>
      <p className="text-muted-foreground">{v.endereco} · Horário: {janelas.join(", ") || "—"} · {formatDateTime(v.created_at)}</p>
      {v.orcamento_total !== null && <p className="font-bold">Orçamento: {formatBRL(v.orcamento_total)}</p>}
      {open && (
        <div className="grid gap-2 sm:grid-cols-[1fr_9rem_auto]">
          <select aria-label="Mecânico da visita" className={selectCls} value={mech} onChange={(e) => setMech(e.target.value)}>
            <option value="">Sem mecânico</option>
            {approved.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
          <Input inputMode="decimal" placeholder="Valor da visita" value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor da visita" />
          <Button onClick={agendar}>Salvar</Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <a className="tap flex min-h-10 items-center justify-center rounded-xl border border-border font-semibold" href={whatsappLink(v.customer_telefone, `Olá ${v.customer_nome.split(" ")[0]}, aqui é da Kinho Mecânica sobre a visita ${v.protocolo}.`)} target="_blank" rel="noreferrer">WhatsApp</a>
        {v.status === "aprovado" && <Button onClick={() => update({ status: "em_execucao" }, "Serviço iniciado")}>Iniciar serviço</Button>}
        {open && <Button variant="outline" className="text-destructive" onClick={() => { if (confirm(`Cancelar a visita ${v.protocolo}?`)) update({ status: "cancelada" }, "Visita cancelada"); }}>Cancelar</Button>}
      </div>
    </Card>
  );
}
