import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { whatsappLink } from "@/lib/format";
import { Card, Pill, type Mechanic } from "./shared";

type RegStatus = Database["public"]["Enums"]["mechanic_reg_status"];
const REG_LABEL: Record<RegStatus, string> = { pendente: "Aguardando aprovação", aprovado: "Aprovado", reprovado: "Reprovado", bloqueado: "Bloqueado" };
const AV_LABEL = { online: "Online", ocupado: "Ocupado", offline: "Offline" } as const;

export function AdminMechanics({ mechanics, onChange }: { mechanics: Mechanic[]; onChange: () => void }) {
  async function setStatus(m: Mechanic, s: RegStatus) {
    const { error } = await supabase.rpc("admin_set_mechanic_status", { _mechanic_id: m.id, _status: s });
    if (error) toast.error("Não foi possível atualizar o cadastro");
    else { toast.success(`${m.nome}: ${REG_LABEL[s].toLowerCase()}`); onChange(); }
  }
  const order: RegStatus[] = ["pendente", "aprovado", "bloqueado", "reprovado"];
  const sorted = [...mechanics].sort((a, b) => order.indexOf(a.status_cadastro) - order.indexOf(b.status_cadastro));
  if (sorted.length === 0) return <p className="text-sm text-muted-foreground">Nenhum mecânico cadastrado ainda.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Novos mecânicos se cadastram em Conta → Entrar → “Seja mecânico parceiro”. Aprove aqui para liberar o painel deles.</p>
      {sorted.map((m) => (
        <Card key={m.id} className={m.status_cadastro === "pendente" ? "border-primary" : undefined}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">{m.nome}</p>
            <div className="flex gap-1.5">
              <Pill tone={m.status_cadastro === "pendente" ? "primary" : m.status_cadastro === "aprovado" ? "ok" : "danger"}>{REG_LABEL[m.status_cadastro]}</Pill>
              {m.status_cadastro === "aprovado" && <Pill>{AV_LABEL[m.status_disponibilidade]}</Pill>}
            </div>
          </div>
          <p className="text-muted-foreground">
            {[m.regiao, m.equipamento, m.email].filter(Boolean).join(" · ") || "Sem detalhes"}
          </p>
          <p>Nota {Number(m.rating_avg).toFixed(1)} · {m.rating_count} avaliações{!m.user_id && " · sem conta de acesso"}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {m.telefone && <a className="tap flex min-h-10 items-center justify-center rounded-xl border border-border font-semibold" href={whatsappLink(m.telefone.startsWith("55") ? m.telefone : "55" + m.telefone)} target="_blank" rel="noreferrer">WhatsApp</a>}
            {m.status_cadastro !== "aprovado" && <Button onClick={() => setStatus(m, "aprovado")}>Aprovar</Button>}
            {m.status_cadastro === "pendente" && <Button variant="outline" onClick={() => setStatus(m, "reprovado")}>Reprovar</Button>}
            {m.status_cadastro === "aprovado" && <Button variant="outline" className="text-destructive" onClick={() => { if (confirm(`Bloquear ${m.nome}?`)) setStatus(m, "bloqueado"); }}>Bloquear</Button>}
          </div>
        </Card>
      ))}
    </div>
  );
}
