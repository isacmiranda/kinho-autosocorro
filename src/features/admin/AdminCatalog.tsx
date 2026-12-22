import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { stripExifAndResize, MAX_IMAGE_BYTES } from "@/lib/image";
import { cn } from "@/lib/utils";
import { Card, Pill, selectCls } from "./shared";

type Service = Database["public"]["Tables"]["services"]["Row"];
type Category = Database["public"]["Tables"]["service_categories"]["Row"];
type ServiceForm = {
  nome: string;
  descricao: string;
  category_id: string;
  tipo: "produto" | "servico";
  preco: string;
  permite_instalacao: boolean;
  ativo: boolean;
  imagem_url: string | null;
};

const IMAGE_PATH = /^servicos\/[a-f0-9-]{36}\.jpg$/;

function emptyForm(categoryId = ""): ServiceForm {
  return { nome: "", descricao: "", category_id: categoryId, tipo: "servico", preco: "", permite_instalacao: false, ativo: true, imagem_url: null };
}

export function AdminCatalog() {
  const [items, setItems] = useState<Service[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  async function load() {
    const [services, cats] = await Promise.all([
      supabase.from("services").select("*").order("ordem").order("id"),
      supabase.from("service_categories").select("*").order("ordem"),
    ]);
    if (services.error || cats.error) {
      toast.error("Não foi possível carregar o catálogo");
      return;
    }
    setItems(services.data ?? []);
    setCategories(cats.data ?? []);
  }

  useEffect(() => { void load(); }, []);

  if (!items) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Crie produtos e serviços, personalize textos e valores, envie fotos e pause itens sem apagar o histórico dos pedidos.</p>
      {!creating ? (
        <Button className="w-full" onClick={() => setCreating(true)}>Novo produto ou serviço</Button>
      ) : (
        <ServiceEditor
          categories={categories}
          initial={emptyForm(categories[0]?.id ?? "")}
          nextOrder={Math.max(0, ...items.map((item) => item.ordem)) + 1}
          onCancel={() => setCreating(false)}
          onSaved={() => { setCreating(false); void load(); }}
        />
      )}
      {categories.map((category) => {
        const services = items.filter((item) => item.category_id === category.id);
        if (!services.length) return null;
        return (
          <section key={category.id} className="space-y-2" aria-labelledby={`admin-cat-${category.id}`}>
            <h3 id={`admin-cat-${category.id}`} className="pt-3 text-base">{category.nome}</h3>
            {services.map((service) => (
              <Card key={service.id} className={cn(!service.ativo && "opacity-70")}>
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <CatalogImage service={service} />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{service.nome}</p>
                    <p className="text-xs text-muted-foreground">{service.tipo === "produto" ? "Produto" : "Serviço"} · {service.preco_base === null ? "Sob orçamento" : `R$ ${Number(service.preco_base).toFixed(2).replace(".", ",")}`}</p>
                  </div>
                  <Pill tone={service.ativo ? "ok" : "muted"}>{service.ativo ? "Ativo" : "Pausado"}</Pill>
                </div>
                <Button variant="outline" className="w-full" onClick={() => setEditing(editing === service.id ? null : service.id)}>
                  {editing === service.id ? "Fechar edição" : "Editar item"}
                </Button>
                {editing === service.id && (
                  <ServiceEditor
                    service={service}
                    categories={categories}
                    initial={{
                      nome: service.nome,
                      descricao: service.descricao ?? "",
                      category_id: service.category_id,
                      tipo: service.tipo,
                      preco: service.preco_base === null ? "" : String(service.preco_base),
                      permite_instalacao: service.permite_instalacao,
                      ativo: service.ativo,
                      imagem_url: service.imagem_url,
                    }}
                    onCancel={() => setEditing(null)}
                    onSaved={() => { setEditing(null); void load(); }}
                  />
                )}
              </Card>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function CatalogImage({ service }: { service: Service }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const path = service.imagem_url;
    if (!path) { setUrl(null); return; }
    if (/^https?:\/\//.test(path)) { setUrl(path); return; }
    void supabase.storage.from("catalogo").createSignedUrl(path, 3600).then(({ data }) => {
      if (alive) setUrl(data?.signedUrl ?? null);
    });
    return () => { alive = false; };
  }, [service.imagem_url]);
  return url ? (
    <img src={url} alt="" width={64} height={64} loading="lazy" className="h-16 w-16 rounded-xl object-cover" />
  ) : (
    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-elevated text-muted-foreground"><Camera aria-hidden /></div>
  );
}

function ServiceEditor({ service, categories, initial, nextOrder, onCancel, onSaved }: {
  service?: Service;
  categories: Category[];
  initial: ServiceForm;
  nextOrder?: number;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preview) return;
    if (!f.imagem_url) return;
    if (/^https?:\/\//.test(f.imagem_url)) { setPreview(f.imagem_url); return; }
    void supabase.storage.from("catalogo").createSignedUrl(f.imagem_url, 3600).then(({ data }) => setPreview(data?.signedUrl ?? null));
  }, [f.imagem_url, preview]);

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) { toast.error("Escolha uma imagem"); return; }
    if (file.size > MAX_IMAGE_BYTES) { toast.error("A imagem deve ter no máximo 10 MB"); return; }
    setUploading(true);
    let newPath: string | null = null;
    try {
      const blob = await stripExifAndResize(file, 1200);
      newPath = `servicos/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("catalogo").upload(newPath, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      if (service) {
        const { error: updateError } = await supabase.from("services").update({ imagem_url: newPath }).eq("id", service.id);
        if (updateError) throw updateError;
        if (service.imagem_url && IMAGE_PATH.test(service.imagem_url)) await supabase.storage.from("catalogo").remove([service.imagem_url]);
      }
      setF((current) => ({ ...current, imagem_url: newPath }));
      setPreview(URL.createObjectURL(blob));
      toast.success("Foto adicionada");
    } catch {
      if (newPath && service) await supabase.storage.from("catalogo").remove([newPath]);
      toast.error("Não foi possível enviar a foto");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeImage() {
    if (!f.imagem_url) return;
    setSaving(true);
    if (service) {
      const { error } = await supabase.from("services").update({ imagem_url: null }).eq("id", service.id);
      if (error) { setSaving(false); toast.error("Não foi possível remover a foto"); return; }
    }
    if (IMAGE_PATH.test(f.imagem_url)) await supabase.storage.from("catalogo").remove([f.imagem_url]);
    setF({ ...f, imagem_url: null });
    setPreview(null);
    setSaving(false);
    toast.success("Foto removida");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const price = f.preco.trim() === "" ? null : Number(f.preco.replace(",", "."));
    if (f.nome.trim().length < 2) { toast.error("Informe o nome do item"); return; }
    if (!f.category_id) { toast.error("Escolha uma categoria"); return; }
    if (price !== null && (!Number.isFinite(price) || price < 0)) { toast.error("Preço inválido"); return; }
    setSaving(true);
    const values = {
      nome: f.nome.trim(),
      descricao: f.descricao.trim() || null,
      category_id: f.category_id,
      tipo: f.tipo,
      preco_base: price,
      permite_instalacao: f.permite_instalacao,
      ativo: f.ativo,
      imagem_url: f.imagem_url,
    };
    const result = service
      ? await supabase.from("services").update(values).eq("id", service.id)
      : await supabase.from("services").insert({ ...values, ordem: nextOrder ?? 1 });
    setSaving(false);
    if (result.error) { toast.error("Não foi possível salvar o item"); return; }
    toast.success(service ? "Item atualizado" : "Item cadastrado");
    onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-3 border-t border-border pt-3">
      <div className="flex items-center gap-3">
        {preview ? <img src={preview} alt="Prévia do item" width={88} height={88} className="h-22 w-22 rounded-xl object-cover" /> : <div className="flex h-22 w-22 items-center justify-center rounded-xl border border-dashed border-border text-muted-foreground"><Camera aria-hidden /></div>}
        <div className="flex-1 space-y-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          <Button type="button" variant="outline" className="w-full" disabled={uploading || saving} onClick={() => fileRef.current?.click()}>
            {uploading ? <Loader2 className="animate-spin" aria-hidden /> : <Camera aria-hidden />} {f.imagem_url ? "Trocar foto" : "Adicionar foto"}
          </Button>
          {f.imagem_url && <Button type="button" variant="ghost" className="w-full text-destructive" disabled={saving} onClick={() => void removeImage()}><Trash2 aria-hidden /> Remover foto</Button>}
        </div>
      </div>
      <div className="space-y-1"><Label htmlFor={`name-${service?.id ?? "new"}`}>Nome</Label><Input id={`name-${service?.id ?? "new"}`} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
      <div className="space-y-1"><Label htmlFor={`desc-${service?.id ?? "new"}`}>Descrição</Label><Textarea id={`desc-${service?.id ?? "new"}`} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1"><Label htmlFor={`cat-${service?.id ?? "new"}`}>Categoria</Label><select id={`cat-${service?.id ?? "new"}`} className={selectCls} value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}><option value="">Escolha…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor={`type-${service?.id ?? "new"}`}>Tipo</Label><select id={`type-${service?.id ?? "new"}`} className={selectCls} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as ServiceForm["tipo"] })}><option value="servico">Serviço</option><option value="produto">Produto</option></select></div>
      </div>
      <div className="space-y-1"><Label htmlFor={`price-${service?.id ?? "new"}`}>Preço (vazio = sob orçamento)</Label><Input id={`price-${service?.id ?? "new"}`} inputMode="decimal" value={f.preco} onChange={(e) => setF({ ...f, preco: e.target.value })} /></div>
      <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"><span>Permitir cobrar instalação</span><Switch checked={f.permite_instalacao} onCheckedChange={(value) => setF({ ...f, permite_instalacao: value })} aria-label="Permitir instalação" /></label>
      <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"><span>{f.ativo ? "Visível no catálogo" : "Pausado no catálogo"}</span><Switch checked={f.ativo} onCheckedChange={(value) => setF({ ...f, ativo: value })} aria-label="Item visível no catálogo" /></label>
      <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={saving || uploading}>{saving ? "Salvando…" : "Salvar item"}</Button></div>
    </form>
  );
}
