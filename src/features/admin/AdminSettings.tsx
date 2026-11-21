import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Card } from "./shared";

interface Form {
  whatsapp_plantao: string; endereco: string; locomocao_padrao: string; instalacao_padrao: string; visita_tecnica_valor: string;
  pix_chave: string; pix_tipo: string; pix_beneficiario: string; pix_banco: string; pix_cidade: string;
  razao_social: string; cnpj: string; email_dpo: string;
}

export function AdminSettings() {
  const [f, setF] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    supabase.from("app_settings").select("chave, valor").then(({ data }) => {
      const m = Object.fromEntries((data ?? []).map((r) => [r.chave, r.valor])) as Record<string, unknown>;
      const pix = (m.pix ?? {}) as Record<string, string>;
      const ctl = (m.controlador ?? {}) as Record<string, string | null>;
      setF({
        whatsapp_plantao: String(m.whatsapp_plantao ?? ""), endereco: String(m.endereco ?? ""),
        locomocao_padrao: String(m.locomocao_padrao ?? "80"), instalacao_padrao: String(m.instalacao_padrao ?? "0"),
        visita_tecnica_valor: m.visita_tecnica_valor == null ? "" : String(m.visita_tecnica_valor),
        pix_chave: pix.chave ?? "", pix_tipo: pix.tipo ?? "", pix_beneficiario: pix.beneficiario ?? "", pix_banco: pix.banco ?? "", pix_cidade: pix.cidade ?? "",
        razao_social: ctl.razao_social ?? "", cnpj: ctl.cnpj ?? "", email_dpo: ctl.email_dpo ?? "",
      });
    });
  }, []);
  if (!f) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  const num = (s: string) => Number(s.replace(",", "."));
  async function save() {
    if (!f) return;
    for (const [k, v] of [["Locomoção", f.locomocao_padrao], ["Instalação", f.instalacao_padrao]] as const) {
      if (Number.isNaN(num(v)) || num(v) < 0) { toast.error(`${k}: valor inválido`); return; }
    }
    if (f.visita_tecnica_valor && (Number.isNaN(num(f.visita_tecnica_valor)) || num(f.visita_tecnica_valor) < 0)) { toast.error("Visita técnica: valor inválido"); return; }
    if (!f.pix_chave.trim() || !f.pix_beneficiario.trim()) { toast.error("Informe a chave Pix e o beneficiário"); return; }
    setSaving(true);
    const updates: [string, Json][] = [
      ["whatsapp_plantao", f.whatsapp_plantao.replace(/\D/g, "")],
      ["endereco", f.endereco.trim()],
      ["locomocao_padrao", num(f.locomocao_padrao)],
      ["instalacao_padrao", num(f.instalacao_padrao)],
      ["visita_tecnica_valor", f.visita_tecnica_valor ? num(f.visita_tecnica_valor) : null],
      ["pix", { chave: f.pix_chave.trim(), tipo: f.pix_tipo.trim(), beneficiario: f.pix_beneficiario.trim(), banco: f.pix_banco.trim(), cidade: f.pix_cidade.trim() }],
      ["controlador", { razao_social: f.razao_social.trim() || null, cnpj: f.cnpj.trim() || null, email_dpo: f.email_dpo.trim() || null }],
    ];
    const results = await Promise.all(updates.map(([chave, valor]) => supabase.from("app_settings").update({ valor }).eq("chave", chave)));
    setSaving(false);
    if (results.some((r) => r.error)) toast.error("Algumas configurações não foram salvas");
    else toast.success("Configurações salvas");
  }
  const field = (k: keyof Form, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
    </div>
  );
  return (
    <div className="space-y-4">
      <Card>
        <h3 className="text-base">Taxas</h3>
        {field("locomocao_padrao", "Taxa de locomoção (R$)", { inputMode: "decimal" })}
        {field("instalacao_padrao", "Instalação de acessórios (R$)", { inputMode: "decimal" })}
        {field("visita_tecnica_valor", "Visita técnica (R$) — vazio = a combinar", { inputMode: "decimal" })}
      </Card>
      <Card>
        <h3 className="text-base">Contato</h3>
        {field("whatsapp_plantao", "WhatsApp do plantão (com DDI e DDD)", { inputMode: "tel" })}
        {field("endereco", "Endereço da oficina")}
      </Card>
      <Card>
        <h3 className="text-base">Recebimento Pix</h3>
        {field("pix_chave", "Chave Pix")}
        {field("pix_tipo", "Tipo da chave (CNPJ, CPF, e-mail, telefone, aleatória)")}
        {field("pix_beneficiario", "Nome do beneficiário")}
        {field("pix_banco", "Banco")}
        {field("pix_cidade", "Cidade")}
      </Card>
      <Card>
        <h3 className="text-base">Empresa (Privacidade e Termos)</h3>
        {field("razao_social", "Razão social")}
        {field("cnpj", "CNPJ", { inputMode: "numeric" })}
        {field("email_dpo", "E-mail para pedidos sobre dados pessoais", { type: "email" })}
      </Card>
      <Button className="w-full" disabled={saving} onClick={save}>{saving ? "Salvando…" : "Salvar configurações"}</Button>
    </div>
  );
}
