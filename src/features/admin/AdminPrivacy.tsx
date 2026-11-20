import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatDateTime } from "@/lib/format";
import { Card, Pill, selectCls, type DataRequest } from "./shared";

type RStatus = Database["public"]["Enums"]["data_request_status"];
type RType = Database["public"]["Enums"]["data_request_type"];
const S_LABEL: Record<RStatus, string> = { aberta: "Aberta", em_andamento: "Em andamento", concluida: "Concluída", negada: "Negada" };
const T_LABEL: Record<RType, string> = {
  confirmacao: "Confirmar se tratamos dados", acesso: "Acesso aos dados", correcao: "Correção", anonimizacao: "Anonimização",
  exclusao: "Exclusão", portabilidade: "Portabilidade", revogacao: "Revogar consentimento",
};

export function AdminPrivacy({ requests, onChange }: { requests: DataRequest[]; onChange: () => void }) {
  if (requests.length === 0) return <p className="text-sm text-muted-foreground">Nenhuma solicitação de dados pessoais.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">A lei pede resposta em até 15 dias. Responda o titular pelo contato informado e registre aqui.</p>
      {requests.map((r) => <RequestRow key={r.id} r={r} onChange={onChange} />)}
    </div>
  );
}

function RequestRow({ r, onChange }: { r: DataRequest; onChange: () => void }) {
  const [status, setStatus] = useState<RStatus>(r.status);
  const [resposta, setResposta] = useState(r.resposta ?? "");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const late = (r.status === "aberta" || r.status === "em_andamento") && r.prazo < today;
  async function save() {
    const { error } = await supabase.from("data_requests").update({ status, resposta: resposta || null }).eq("id", r.id);
    if (error) toast.error("Não foi possível salvar"); else { toast.success("Solicitação atualizada"); onChange(); }
  }
  return (
    <Card className={late ? "border-destructive" : r.status === "aberta" ? "border-primary" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{r.protocolo} · {T_LABEL[r.tipo]}</p>
        <Pill tone={late ? "danger" : r.status === "aberta" ? "primary" : "muted"}>{late ? "Prazo vencido" : S_LABEL[r.status]}</Pill>
      </div>
      <p>{r.titular_nome} · {r.titular_contato}</p>
      {r.detalhes && <p className="text-muted-foreground">{r.detalhes}</p>}
      <p className="text-muted-foreground">Recebida {formatDateTime(r.created_at)} · Prazo {r.prazo.split("-").reverse().join("/")}</p>
      <select aria-label="Situação" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as RStatus)}>
        {(Object.keys(S_LABEL) as RStatus[]).map((s) => <option key={s} value={s}>{S_LABEL[s]}</option>)}
      </select>
      <Textarea placeholder="Resposta enviada ao titular" value={resposta} onChange={(e) => setResposta(e.target.value)} />
      <Button className="w-full" onClick={save}>Salvar</Button>
    </Card>
  );
}
