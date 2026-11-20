import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card } from "./shared";

type Service = Database["public"]["Tables"]["services"]["Row"] & { service_categories: { nome: string; ordem: number } | null };

export function AdminCatalog() {
  const [items, setItems] = useState<Service[] | null>(null);
  async function load() {
    const { data, error } = await supabase.from("services").select("*, service_categories(nome, ordem)").order("ordem");
    if (error) toast.error("Não foi possível carregar o catálogo");
    setItems(((data ?? []) as Service[]).sort((a, b) => (a.service_categories?.ordem ?? 0) - (b.service_categories?.ordem ?? 0) || a.ordem - b.ordem));
  }
  useEffect(() => { load(); }, []);
  if (!items) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  let lastCat = "";
  return (
    <div className="space-y-2">
      {items.map((s) => {
        const cat = s.service_categories?.nome ?? "Outros";
        const header = cat !== lastCat ? <h3 key={"h" + s.id} className="pt-3 text-base">{cat}</h3> : null;
        lastCat = cat;
        return (<div key={s.id} className="space-y-2">{header}<ServiceRow s={s} onSaved={load} /></div>);
      })}
    </div>
  );
}

function ServiceRow({ s, onSaved }: { s: Service; onSaved: () => void }) {
  const [preco, setPreco] = useState(s.preco_base === null ? "" : String(s.preco_base));
  const [ativo, setAtivo] = useState(s.ativo);
  const dirty = preco !== (s.preco_base === null ? "" : String(s.preco_base)) || ativo !== s.ativo;
  async function save() {
    const valor = preco.trim() === "" ? null : Number(preco.replace(",", "."));
    if (valor !== null && (Number.isNaN(valor) || valor < 0)) { toast.error("Preço inválido"); return; }
    const { error } = await supabase.from("services").update({ preco_base: valor, ativo }).eq("id", s.id);
    if (error) toast.error("Não foi possível salvar"); else { toast.success(`${s.nome} atualizado`); onSaved(); }
  }
  return (
    <Card className={!ativo ? "opacity-70" : undefined}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">{s.nome}</p>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          {ativo ? "Ativo" : "Oculto"}
          <Switch checked={ativo} onCheckedChange={setAtivo} aria-label={`Mostrar ${s.nome} no app`} />
        </label>
      </div>
      <div className="flex gap-2">
        <Input inputMode="decimal" placeholder="Sem preço = sob orçamento" value={preco} onChange={(e) => setPreco(e.target.value)} aria-label={`Preço de ${s.nome}`} />
        <Button disabled={!dirty} onClick={save}>Salvar</Button>
      </div>
    </Card>
  );
}
