import { useServerFn } from "@tanstack/react-start";
import { createMechanicAccess, registerMechanicWithAccess } from "@/features/account/access.functions";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { whatsappLink } from "@/lib/format";
import { Card, Pill, type Mechanic } from "./shared";

type RegStatus = Database["public"]["Enums"]["mechanic_reg_status"];
const REG_LABEL: Record<RegStatus, string> = { pendente: "Aguardando aprovação", aprovado: "Aprovado", reprovado: "Reprovado", bloqueado: "Bloqueado" };
const AV_LABEL = { online: "Online", ocupado: "Ocupado", offline: "Offline" } as const;

export function AdminMechanics({ mechanics, adminIds, onChange }: { mechanics: Mechanic[]; adminIds: Set<string>; onChange: () => void }) {
  async function setAdmin(m: Mechanic, value: boolean) {
    if (!m.user_id) { toast.error("O mecânico precisa entrar na conta antes de virar administrador"); return; }
    if (!confirm(value ? `Dar acesso administrativo a ${m.nome}? Ele poderá ver faturamento e gerenciar o app.` : `Remover o acesso administrativo de ${m.nome}?`)) return;
    const { error } = await supabase.rpc("admin_set_mechanic_admin", { _mechanic_id: m.id, _is_admin: value });
    if (error) toast.error(error.message.includes("protegido") || error.message.includes("proprio") ? "O administrador principal não pode perder o próprio acesso" : "Não foi possível alterar o acesso");
    else { toast.success(value ? "Mecânico promovido a administrador" : "Acesso administrativo removido"); onChange(); }
  }

  async function setStatus(m: Mechanic, s: RegStatus) {
    const { error } = await supabase.rpc("admin_set_mechanic_status", { _mechanic_id: m.id, _status: s });
    if (error) toast.error("Não foi possível atualizar o cadastro");
    else { toast.success(`${m.nome}: ${REG_LABEL[s].toLowerCase()}`); onChange(); }
  }
  const [editing, setEditing] = useState<string | null>(null);
  async function remove(m: Mechanic) {
    if (!confirm(`Excluir ${m.nome}? Os chamados antigos continuam salvos.`)) return;
    const { error } = await supabase.rpc("admin_delete_mechanic", { _id: m.id });
    if (error) toast.error("Não foi possível excluir");
    else { toast.success(`${m.nome} excluído`); onChange(); }
  }
  const order: RegStatus[] = ["pendente", "aprovado", "bloqueado", "reprovado"];
  const sorted = [...mechanics].sort((a, b) => order.indexOf(a.status_cadastro) - order.indexOf(b.status_cadastro));
  return (
    <div className="space-y-3">
      <NewMechanicForm onCreated={onChange} />
      <p className="text-sm text-muted-foreground">O mecânico cadastrado entra em Conta → Entrar com o mesmo e-mail, pelo Google ou criando uma senha, e o painel dele é liberado na hora. Quem se cadastrar sozinho em “Seja mecânico parceiro” aparece aqui para aprovação.</p>
      {sorted.length === 0 && <p className="text-sm text-muted-foreground">Nenhum mecânico cadastrado ainda.</p>}
      {sorted.map((m) => (
        <Card key={m.id} className={m.status_cadastro === "pendente" ? "border-primary" : undefined}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">{m.nome}</p>
            <div className="flex gap-1.5">
              <Pill tone={m.status_cadastro === "pendente" ? "primary" : m.status_cadastro === "aprovado" ? "ok" : "danger"}>{REG_LABEL[m.status_cadastro]}</Pill>
              {m.status_cadastro === "aprovado" && <Pill>{AV_LABEL[m.status_disponibilidade]}</Pill>}
              {m.user_id && adminIds.has(m.user_id) && <Pill tone="primary">Administrador</Pill>}
            </div>
          </div>
          <p className="text-muted-foreground">
            {[m.regiao, m.equipamento, m.email].filter(Boolean).join(" · ") || "Sem detalhes"}
          </p>
          <p>Nota {Number(m.rating_avg).toFixed(1)} · {m.rating_count} avaliações{!m.user_id && " · sem conta de acesso"}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {m.telefone && <a className="tap flex min-h-10 items-center justify-center rounded-xl border border-border font-semibold" href={whatsappLink(m.telefone.startsWith("55") ? m.telefone : "55" + m.telefone)} target="_blank" rel="noreferrer">WhatsApp</a>}
            {m.status_cadastro !== "aprovado" && <Button onClick={() => setStatus(m, "aprovado")}>{m.status_cadastro === "bloqueado" ? "Reativar" : "Aprovar"}</Button>}
            {m.status_cadastro === "pendente" && <Button variant="outline" onClick={() => setStatus(m, "reprovado")}>Reprovar</Button>}
            {m.status_cadastro === "aprovado" && <Button variant="outline" onClick={() => { if (confirm(`Pausar ${m.nome}? Ele deixa de receber chamados.`)) setStatus(m, "bloqueado"); }}>Pausar</Button>}
            {m.status_cadastro === "bloqueado" && <Pill tone="danger">Pausado</Pill>}
            <Button variant="outline" onClick={() => setEditing(editing === m.id ? null : m.id)}>Editar</Button>
            {m.status_cadastro === "aprovado" && m.user_id && (
              <Button variant="outline" onClick={() => setAdmin(m, !(m.user_id && adminIds.has(m.user_id)))}>
                {m.user_id && adminIds.has(m.user_id) ? "Remover admin" : "Tornar admin"}
              </Button>
            )}
            <Button variant="outline" className="text-destructive" onClick={() => remove(m)}>Excluir</Button>
          </div>
          {!m.user_id && m.email && m.status_cadastro === "aprovado" && <MechanicAccess m={m} />}
          {editing === m.id && <EditMechanicForm m={m} onDone={() => { setEditing(null); onChange(); }} />}
        </Card>
      ))}
    </div>
  );
}

const EMPTY = { nome: "", telefone: "", email: "", regiao: "", equipamento: "", password: "" };

function NewMechanicForm({ onCreated }: { onCreated: () => void }) {
  const register = useServerFn(registerMechanicWithAccess);
  const [role, setRole] = useState<"mecanico" | "admin">("mecanico");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  if (!open) return <Button className="w-full" onClick={() => setOpen(true)}>Cadastrar mecânico</Button>;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.nome.trim().length < 2) { toast.error("Informe o nome"); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) { toast.error("Informe um e-mail válido"); return; }
    if (f.telefone.replace(/\D/g, "").length < 10) { toast.error("Informe o telefone com DDD"); return; }
    setSaving(true);
    try {
      const result = await register({ data: { ...f, role } });
      window.__lovableEvents?.track?.("project.mechanic_registered", { source: "admin" });
      toast.success(result.confirmationSent ? "Cadastro e acesso criados. O titular deve confirmar o e-mail para entrar." : "Acesso criado; o e-mail de confirmação não foi enviado. Reenvie pela tela Entrar.");
      setF(EMPTY); setRole("mecanico"); setOpen(false); onCreated();
    } catch (error) { setF((current) => ({ ...current, password: "" })); toast.error(error instanceof Error ? error.message : "Não foi possível cadastrar"); onCreated(); }
    finally { setSaving(false); }
  }
  const field = (k: keyof typeof EMPTY, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`mec-${k}`}>{label}</Label>
      <Input id={`mec-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
    </div>
  );
  return (
    <Card>
      <form onSubmit={save} className="space-y-3">
        <h3 className="text-base">Novo mecânico</h3>
        {field("nome", "Nome completo", { autoComplete: "off" })}
        {field("telefone", "Telefone / WhatsApp com DDD", { inputMode: "tel" })}
        {field("email", "E-mail de acesso", { type: "email", inputMode: "email", required: true })}
        {field("password", "Senha inicial", { type: "password", autoComplete: "new-password", required: true, minLength: 8, maxLength: 128 })}
        <fieldset className="space-y-2"><legend className="font-semibold">Perfil de acesso</legend><label className="flex items-center gap-2"><input type="radio" name="new-role" checked={role === "mecanico"} onChange={() => setRole("mecanico")} />Mecânico comum</label><label className="flex items-center gap-2"><input type="radio" name="new-role" checked={role === "admin"} onChange={() => setRole("admin")} />Administrador</label></fieldset>
        <p className="text-xs text-muted-foreground">A senha deve ter pelo menos 8 caracteres. Entregue-a com segurança. O titular confirma o e-mail e pode mudar a senha em Conta. Administradores podem gerenciar o app e ver o faturamento.</p>
        {field("regiao", "Região de atendimento (opcional)")}
        {field("equipamento", "Equipamento / veículo (opcional)")}
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => { setOpen(false); setF(EMPTY); setRole("mecanico"); }}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando…" : "Cadastrar"}</Button>
        </div>
      </form>
    </Card>
  );
}

function EditMechanicForm({ m, onDone }: { m: Mechanic; onDone: () => void }) {
  const [f, setF] = useState({ nome: m.nome, telefone: m.telefone ?? "", email: m.email ?? "", regiao: m.regiao ?? "", equipamento: m.equipamento ?? "" });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.rpc("admin_update_mechanic", { _id: m.id, _nome: f.nome, _telefone: f.telefone, _email: f.email, _regiao: f.regiao, _equipamento: f.equipamento });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar"); return; }
    toast.success("Cadastro atualizado"); onDone();
  }
  const labels: Record<keyof typeof f, string> = { nome: "Nome", telefone: "Telefone / WhatsApp", email: "E-mail", regiao: "Região", equipamento: "Equipamento" };
  return (
    <form onSubmit={save} className="space-y-2 border-t border-border pt-3">
      {(Object.keys(labels) as (keyof typeof f)[]).map((k) => (
        <div key={k} className="space-y-1">
          <Label htmlFor={`ed-${m.id}-${k}`}>{labels[k]}</Label>
          <Input id={`ed-${m.id}-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </div>
      ))}
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando…" : "Salvar alterações"}</Button>
    </form>
  );
}

function MechanicAccess({ m }: { m: Mechanic }) {
  const [role, setRole] = useState<"mecanico" | "admin">("mecanico");
  const create = useServerFn(createMechanicAccess);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  if (!open) return <Button variant="outline" onClick={() => setOpen(true)}>Criar acesso com senha</Button>;
  return <form className="space-y-2 border-t border-border pt-3" onSubmit={async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await create({ data: { mechanicId: m.id, password, role } });
      setPassword(""); setResult(r.confirmationSent ? "Acesso criado. O mecânico deve confirmar o e-mail antes de entrar com a senha inicial. Depois, pode alterá-la em Conta." : "Acesso criado, mas o e-mail não foi enviado. Peça ao mecânico para criar a conta novamente com o mesmo e-mail na tela Entrar para reenviar a confirmação.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível criar o acesso"); }
    finally { setBusy(false); }
  }}>
    <p className="text-sm">Crie uma senha inicial e entregue-a ao mecânico com segurança. O e-mail será confirmado pelo próprio titular.</p>
    {result ? <p role="status">{result}</p> : <><Label htmlFor={`access-${m.id}`}>Senha inicial</Label><Input id={`access-${m.id}`} type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} /><fieldset><legend>Perfil de acesso</legend><label className="flex gap-2"><input type="radio" name={`role-${m.id}`} checked={role === "mecanico"} onChange={() => setRole("mecanico")} />Mecânico comum</label><label className="flex gap-2"><input type="radio" name={`role-${m.id}`} checked={role === "admin"} onChange={() => setRole("admin")} />Administrador</label></fieldset><Button disabled={busy} type="submit">{busy ? "Criando…" : "Criar acesso"}</Button></>}
    <Button variant="outline" type="button" onClick={() => { setOpen(false); setPassword(""); }}>Fechar</Button>
  </form>;
}
