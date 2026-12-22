import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Banknote,
  Camera,
  CalendarClock,
  Check,
  CreditCard,
  Loader2,
  LocateFixed,
  Minus,
  Plus,
  QrCode,
  Siren,
  Store,
  Truck,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { catalogQuery, settingsQuery } from "@/features/catalog/queries";
import { createOrderFn, createPhotoUploadFn } from "@/features/orders/orders.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, isValidPhoneBR, maskCEP, maskPhoneBR, maskPlate, onlyDigits } from "@/lib/format";
import { stripExifAndResize, MAX_IMAGE_BYTES } from "@/lib/image";
import { addLocalOrder, getSavedCustomer, getSavedVehicles, saveCustomer, saveVehicle, type SavedVehicle } from "@/lib/local-store";
import { cn } from "@/lib/utils";

type SolicitarSearch = { item?: string; categoria?: string };

export const Route = createFileRoute("/solicitar")({
  validateSearch: (s: Record<string, unknown>): SolicitarSearch => ({
    item: typeof s.item === "string" ? s.item : undefined,
    categoria: typeof s.categoria === "string" ? s.categoria : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Solicitar atendimento | Kinho Mecânica" },
      { name: "description", content: "Escolha produtos e serviços, entrega no local ou retirada na oficina, e pague por Pix, cartão ou dinheiro." },
      { property: "og:title", content: "Solicitar atendimento | Kinho Mecânica" },
      { property: "og:description", content: "Atendimento no local ou retirada na oficina, com taxa de entrega configurada pela Kinho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(catalogQuery), context.queryClient.ensureQueryData(settingsQuery)]),
  component: Solicitar,
});

const STEPS = ["Urgência e itens", "Veículo e local", "Seus dados", "Pagamento"];

interface Photo {
  path: string;
  preview: string;
}

function Solicitar() {
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const search = Route.useSearch();
  const navigate = useNavigate();
  const createOrder = useServerFn(createOrderFn);
  const createUpload = useServerFn(createPhotoUploadFn);

  const [modalidade, setModalidade] = useState<"entrega" | "retirada">("entrega");
  const orderable = useMemo(
    () => catalog.filter((c) => (modalidade === "retirada" || c.atendimento_externo) && c.services.some((s) => s.preco_base !== null)),
    [catalog, modalidade],
  );
  const allServices = orderable.flatMap((c) => c.services.filter((s) => s.preco_base !== null));

  const [step, setStep] = useState(0);
  const [urgencia, setUrgencia] = useState<"imediato" | "agendado">("imediato");
  const [agendadoPara, setAgendadoPara] = useState("");
  const [qty, setQty] = useState<Record<string, number>>(() =>
    search.item && allServices.some((s) => s.id === search.item) ? { [search.item]: 1 } : {},
  );
  const [instal, setInstal] = useState<Record<string, boolean>>({});
  const [veiculo, setVeiculo] = useState({ marca: "", modelo: "", placa: "" });
  const [salvarVeiculo, setSalvarVeiculo] = useState(false);
  const [savedVehicles, setSavedVehicles] = useState<SavedVehicle[]>([]);
  const [descricao, setDescricao] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [endereco, setEndereco] = useState("");
  const [cep, setCep] = useState("");
  const [referencia, setReferencia] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [pagamento, setPagamento] = useState<"pix" | "cartao_local" | "dinheiro_local" | null>(null);
  const [troco, setTroco] = useState("");
  const [cPolitica, setCPolitica] = useState(false);
  const [cLocal, setCLocal] = useState(false);
  const [cOfertas, setCOfertas] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const c = getSavedCustomer();
    if (c) {
      setNome(c.nome);
      setTelefone(maskPhoneBR(c.telefone));
    }
    setSavedVehicles(getSavedVehicles());
  }, []);

  const selected = allServices.filter((s) => (qty[s.id] ?? 0) > 0);
  const itemsTotal = selected.reduce((a, s) => a + (s.preco_base ?? 0) * qty[s.id] + (instal[s.id] ? settings.instalacao_padrao : 0), 0);
  const locomocao = modalidade === "entrega" && selected.length > 0 ? settings.locomocao_padrao : 0;
  const estimated = itemsTotal + locomocao;

  function changeModalidade(value: "entrega" | "retirada") {
    setModalidade(value);
    setQty({});
    setInstal({});
    setCoords(null);
    setErrors({});
  }

  function validate(s: number): boolean {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (selected.length === 0) e.itens = "Escolha pelo menos um item";
      if (urgencia === "agendado") {
        if (!agendadoPara) e.agendado = "Escolha data e hora";
        else if (new Date(agendadoPara).getTime() < Date.now() + 15 * 60_000) e.agendado = "Escolha um horário futuro";
      }
    }
    if (s === 1) {
      if (!veiculo.marca.trim()) e.marca = "Informe a marca";
      if (!veiculo.modelo.trim()) e.modelo = "Informe o modelo";
      if (modalidade === "entrega" && endereco.trim().length < 5) e.endereco = "Informe o endereço";
      if (modalidade === "retirada" && settings.endereco.trim().length < 5) e.endereco = "O endereço da oficina ainda não foi configurado. Fale com a Kinho.";
    }
    if (s === 2) {
      if (nome.trim().length < 2) e.nome = "Informe seu nome";
      if (!isValidPhoneBR(telefone)) e.telefone = "WhatsApp inválido";
    }
    if (s === 3) {
      if (!pagamento) e.pagamento = "Escolha a forma de pagamento";
      if (!cPolitica) e.politica = "É preciso aceitar para enviar o pedido";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (!validate(step)) return;
    setStep((v) => Math.min(3, v + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onCep(v: string) {
    const masked = maskCEP(v);
    setCep(masked);
    const d = onlyDigits(masked);
    if (d.length === 8) {
      try {
        const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
        const j = await r.json();
        if (!j.erro && !endereco) setEndereco(`${j.logradouro}, , ${j.bairro}, ${j.localidade} - ${j.uf}`);
      } catch {
        /* manual entry still works */
      }
    }
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      toast.error("Seu aparelho não permite localização");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
        toast.success("Localização capturada. Confirme o endereço abaixo.");
      },
      () => {
        setLocating(false);
        toast.error("Não foi possível obter sua localização. Digite o endereço.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const room = 3 - photos.length;
    const list = Array.from(files).slice(0, room);
    setUploading(true);
    try {
      for (const f of list) {
        if (!f.type.startsWith("image/")) {
          toast.error(`${f.name}: envie apenas imagens`);
          continue;
        }
        if (f.size > MAX_IMAGE_BYTES) {
          toast.error(`${f.name}: máximo 10 MB`);
          continue;
        }
        const blob = await stripExifAndResize(f);
        const { path, token } = await createUpload();
        const { error } = await supabase.storage.from("pedidos").uploadToSignedUrl(path, token, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        setPhotos((p) => [...p, { path, preview: URL.createObjectURL(blob) }]);
      }
    } catch (err) {
      console.error(err);
      toast.error("Não foi possível enviar a foto");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit() {
    if (!validate(3) || !pagamento) return;
    setSubmitting(true);
    try {
      const res = await createOrder({
        data: {
          urgencia,
          modalidade,
          agendado_para: urgencia === "agendado" ? new Date(agendadoPara).toISOString() : null,
          itens: selected.map((s) => ({ service_id: s.id, quantidade: qty[s.id], instalacao: !!instal[s.id] })),
          veiculo: { marca: veiculo.marca, modelo: veiculo.modelo, placa: veiculo.placa },
          descricao_problema: descricao,
          endereco: modalidade === "retirada" ? settings.endereco : endereco,
          cep: modalidade === "retirada" ? "" : cep,
          referencia: modalidade === "retirada" ? "Retirada na oficina" : referencia,
          lat: modalidade === "entrega" ? (coords?.lat ?? null) : null,
          lng: modalidade === "entrega" ? (coords?.lng ?? null) : null,
          fotos: photos.map((p) => p.path),
          nome,
          telefone: onlyDigits(telefone),
          forma_pagamento: pagamento,
          troco_para: troco ? Number(troco.replace(",", ".")) : null,
          consentimentos: { politica: true, localizacao: cLocal, ofertas: cOfertas },
        },
      });
      saveCustomer({ nome, telefone: onlyDigits(telefone) });
      if (salvarVeiculo) saveVehicle(veiculo);
      addLocalOrder({ token: res.token, numero: res.numero, createdAt: new Date().toISOString() });
      toast.success("Pedido enviado!");
      navigate({ to: "/pedido/$token", params: { token: res.token } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível enviar o pedido");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErr = (k: string) =>
    errors[k] ? (
      <p className="mt-1 text-sm text-destructive" role="alert">
        {errors[k]}
      </p>
    ) : null;

  return (
    <main className="pb-40">
      <PageHeader title="Solicitar atendimento" subtitle={`Passo ${step + 1} de 4 · ${STEPS[step]}`}>
        <Progress value={((step + 1) / 4) * 100} className="h-2 bg-surface-elevated [&>div]:bg-primary" aria-label="Progresso" />
      </PageHeader>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          className="space-y-6 px-4"
        >
          {step === 0 && (
            <>
              <section aria-labelledby="modalidade">
                <h2 id="modalidade" className="text-lg">Como você quer receber?</h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {[
                    { v: "entrega" as const, label: "Entrega ou atendimento no local", icon: Truck },
                    { v: "retirada" as const, label: "Retirar na oficina", icon: Store },
                  ].map((option) => (
                    <button key={option.v} type="button" onClick={() => changeModalidade(option.v)} aria-pressed={modalidade === option.v} className={cn("tap flex min-h-24 flex-col items-center justify-center gap-2 rounded-[20px] border-2 p-3 text-center text-sm font-bold", modalidade === option.v ? "border-primary bg-primary/10" : "border-border bg-surface text-muted-foreground")}>
                      <option.icon className="h-6 w-6 text-primary" aria-hidden />
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{modalidade === "entrega" ? `Taxa de entrega/deslocamento: ${formatBRL(settings.locomocao_padrao)}.` : "Retirada sem taxa de entrega."}</p>
              </section>

              <section aria-labelledby="urg">
                <h2 id="urg" className="text-lg">Quando você precisa?</h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {[
                    { v: "imediato" as const, label: "Preciso agora", icon: Siren },
                    { v: "agendado" as const, label: "Agendar", icon: CalendarClock },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setUrgencia(o.v)}
                      aria-pressed={urgencia === o.v}
                      className={cn(
                        "tap flex min-h-20 flex-col items-center justify-center gap-2 rounded-[20px] border-2 p-3 font-bold",
                        urgencia === o.v ? "border-primary bg-primary/10 text-foreground" : "border-border bg-surface text-muted-foreground",
                      )}
                    >
                      <o.icon className={cn("h-6 w-6", urgencia === o.v && "text-primary")} aria-hidden />
                      {o.label}
                    </button>
                  ))}
                </div>
                {urgencia === "agendado" && (
                  <div className="mt-3">
                    <Label htmlFor="ag">Data e hora</Label>
                    <Input id="ag" type="datetime-local" value={agendadoPara} onChange={(e) => setAgendadoPara(e.target.value)} className="mt-1 h-12 bg-surface" />
                    {fieldErr("agendado")}
                  </div>
                )}
              </section>

              {orderable.map((c) => (
                <section key={c.id} aria-labelledby={`s-${c.slug}`}>
                  <h2 id={`s-${c.slug}`} className="text-lg">{c.nome}</h2>
                  <ul className="mt-3 space-y-2">
                    {c.services
                      .filter((s) => s.preco_base !== null)
                      .map((s) => {
                        const q = qty[s.id] ?? 0;
                        return (
                          <li key={s.id} className={cn("rounded-[20px] border bg-surface p-4 transition-colors", q > 0 ? "border-primary" : "border-border")}>
                            <div className="flex items-start gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-bold leading-tight">{s.nome}</p>
                                <p className="mt-1 text-sm font-extrabold text-primary">{formatBRL(s.preco_base)}</p>
                              </div>
                              {q === 0 ? (
                                <Button size="sm" className="h-11" onClick={() => setQty({ ...qty, [s.id]: 1 })} aria-label={`Adicionar ${s.nome}`}>
                                  <Plus aria-hidden /> Adicionar
                                </Button>
                              ) : (
                                <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-elevated">
                                  <button className="tap flex h-11 w-11 items-center justify-center" onClick={() => setQty({ ...qty, [s.id]: q - 1 })} aria-label={`Diminuir ${s.nome}`}>
                                    <Minus className="h-4 w-4" aria-hidden />
                                  </button>
                                  <span className="w-6 text-center font-extrabold" aria-live="polite">{q}</span>
                                  <button className="tap flex h-11 w-11 items-center justify-center" onClick={() => setQty({ ...qty, [s.id]: Math.min(10, q + 1) })} aria-label={`Aumentar ${s.nome}`}>
                                    <Plus className="h-4 w-4" aria-hidden />
                                  </button>
                                </div>
                              )}
                            </div>
                            {q > 0 && s.permite_instalacao && (
                              <label className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
                                <span>Incluir instalação ({formatBRL(settings.instalacao_padrao)})</span>
                                <Switch checked={!!instal[s.id]} onCheckedChange={(v) => setInstal({ ...instal, [s.id]: v })} aria-label={`Incluir instalação de ${s.nome}`} />
                              </label>
                            )}
                          </li>
                        );
                      })}
                  </ul>
                </section>
              ))}
              {fieldErr("itens")}
              <p className="text-sm text-muted-foreground">
                Precisa de oficina?{" "}
                <Link to="/catalogo" search={{ categoria: "oficina" }} className="font-bold text-link">
                  Ver serviços sob orçamento
                </Link>
              </p>
            </>
          )}

          {step === 1 && (
            <>
              <section aria-labelledby="veic" className="space-y-3">
                <h2 id="veic" className="text-lg">Seu veículo</h2>
                {savedVehicles.length > 0 && (
                  <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                    {savedVehicles.map((v, i) => (
                      <button key={i} type="button" onClick={() => setVeiculo(v)} className="tap min-h-10 shrink-0 rounded-full border border-border bg-surface px-4 text-sm font-bold">
                        {v.marca} {v.modelo}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="marca">Marca</Label>
                    <Input id="marca" value={veiculo.marca} onChange={(e) => setVeiculo({ ...veiculo, marca: e.target.value })} placeholder="Ex.: Fiat" className="mt-1 h-12 bg-surface" />
                    {fieldErr("marca")}
                  </div>
                  <div>
                    <Label htmlFor="modelo">Modelo</Label>
                    <Input id="modelo" value={veiculo.modelo} onChange={(e) => setVeiculo({ ...veiculo, modelo: e.target.value })} placeholder="Ex.: Uno" className="mt-1 h-12 bg-surface" />
                    {fieldErr("modelo")}
                  </div>
                </div>
                <div>
                  <Label htmlFor="placa">Placa (opcional)</Label>
                  <Input id="placa" value={veiculo.placa} onChange={(e) => setVeiculo({ ...veiculo, placa: maskPlate(e.target.value) })} placeholder="ABC1D23" className="mt-1 h-12 bg-surface uppercase" autoCapitalize="characters" />
                </div>
                <div>
                  <Label htmlFor="desc">Descreva o problema do veículo (opcional)</Label>
                  <Textarea id="desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={800} placeholder="Ex.: o carro não liga, só faz um clique. Luz da bateria acendeu ontem. Tem cheiro de queimado?" className="mt-1 min-h-24 bg-surface" />
                </div>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={salvarVeiculo} onCheckedChange={(v) => setSalvarVeiculo(v === true)} className="mt-0.5" />
                  <span>Salvar este veículo neste aparelho para próximos pedidos</span>
                </label>
              </section>

              <section aria-labelledby="fotos">
                <h2 id="fotos" className="text-lg">Fotos (até 3, opcional)</h2>
                <p className="text-sm text-muted-foreground">Removemos a localização e outros dados ocultos das fotos antes de enviar.</p>
                <div className="mt-3 flex gap-3">
                  {photos.map((p, i) => (
                    <div key={p.path} className="relative h-20 w-20 overflow-hidden rounded-2xl border border-border">
                      <img src={p.preview} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                      <button aria-label={`Remover foto ${i + 1}`} onClick={() => setPhotos(photos.filter((x) => x.path !== p.path))} className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-background/90">
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                  {photos.length < 3 && (
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="tap flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border bg-surface text-xs font-bold text-muted-foreground">
                      {uploading ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <Camera className="h-6 w-6" aria-hidden />}
                      {uploading ? "Enviando" : "Adicionar"}
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
                </div>
              </section>

              {modalidade === "entrega" ? <section aria-labelledby="local" className="space-y-3">
                <h2 id="local" className="text-lg">Onde será a entrega ou o atendimento?</h2>
                <Button type="button" variant="surface" className="w-full" onClick={locate} disabled={locating}>
                  {locating ? <Loader2 className="animate-spin" aria-hidden /> : <LocateFixed aria-hidden />}
                  {coords ? "Localização capturada" : "Usar minha localização"}
                </Button>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1">
                    <Label htmlFor="cep">CEP</Label>
                    <Input id="cep" inputMode="numeric" value={cep} onChange={(e) => onCep(e.target.value)} placeholder="00000-000" className="mt-1 h-12 bg-surface" />
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="ref">Ponto de referência</Label>
                    <Input id="ref" value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Ex.: em frente à padaria" className="mt-1 h-12 bg-surface" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="end">Endereço completo</Label>
                  <Input id="end" value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro" className="mt-1 h-12 bg-surface" />
                  {fieldErr("endereco")}
                </div>
              </section> : <section aria-labelledby="retirada" className="space-y-3 rounded-[20px] border border-primary/30 bg-primary/5 p-4">
                <h2 id="retirada" className="text-lg">Retirada na oficina</h2>
                <p className="text-sm">Retire seu pedido neste endereço:</p>
                <p className="font-bold">{settings.endereco || "Endereço ainda não configurado"}</p>
                <p className="text-sm text-muted-foreground">Você não paga taxa de entrega. A Kinho confirmará a disponibilidade antes da retirada.</p>
                {fieldErr("endereco")}
              </section>}
            </>
          )}

          {step === 2 && (
            <section aria-labelledby="dados" className="space-y-3">
              <h2 id="dados" className="text-lg">Seus dados</h2>
              <p className="text-sm text-muted-foreground">Sem cadastro. Usamos só para o profissional falar com você.</p>
              <div>
                <Label htmlFor="nome">Nome</Label>
                <Input id="nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 h-12 bg-surface" />
                {fieldErr("nome")}
              </div>
              <div>
                <Label htmlFor="tel">WhatsApp</Label>
                <Input id="tel" type="tel" inputMode="tel" autoComplete="tel" value={telefone} onChange={(e) => setTelefone(maskPhoneBR(e.target.value))} placeholder="(11) 91234-5678" className="mt-1 h-12 bg-surface" />
                {fieldErr("telefone")}
              </div>
            </section>
          )}

          {step === 3 && (
            <>
              <section aria-labelledby="pag">
                <h2 id="pag" className="text-lg">Forma de pagamento</h2>
                <div className="mt-3 space-y-2" role="radiogroup" aria-label="Forma de pagamento">
                  {[
                    { v: "pix" as const, label: "Pix", text: "QR Code e Copia e Cola após o pedido", icon: QrCode },
                    { v: "cartao_local" as const, label: `Cartão ${modalidade === "retirada" ? "na retirada" : "na entrega"}`, text: modalidade === "retirada" ? "Pague na maquininha ao retirar" : "Pague na maquininha do profissional", icon: CreditCard },
                    { v: "dinheiro_local" as const, label: `Dinheiro ${modalidade === "retirada" ? "na retirada" : "na entrega"}`, text: modalidade === "retirada" ? "Pague em dinheiro ao retirar" : "Pague em dinheiro ao profissional", icon: Banknote },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      role="radio"
                      aria-checked={pagamento === o.v}
                      onClick={() => setPagamento(o.v)}
                      className={cn("tap flex w-full items-center gap-3 rounded-[20px] border-2 bg-surface p-4 text-left", pagamento === o.v ? "border-primary" : "border-border")}
                    >
                      <o.icon className="h-6 w-6 text-primary" aria-hidden />
                      <span className="flex-1">
                        <span className="block font-bold">{o.label}</span>
                        <span className="block text-sm text-muted-foreground">{o.text}</span>
                      </span>
                      {pagamento === o.v && <Check className="h-5 w-5 text-primary" aria-hidden />}
                    </button>
                  ))}
                </div>
                {fieldErr("pagamento")}
                {pagamento === "dinheiro_local" && (
                  <div className="mt-3">
                    <Label htmlFor="troco">Precisa de troco para quanto? (opcional)</Label>
                    <Input id="troco" inputMode="decimal" value={troco} onChange={(e) => setTroco(e.target.value.replace(/[^\d,.]/g, ""))} placeholder="Ex.: 200" className="mt-1 h-12 bg-surface" />
                  </div>
                )}
              </section>

              <section aria-labelledby="resumo" className="rounded-[20px] border border-border bg-surface p-4">
                <h2 id="resumo" className="text-lg">Resumo</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {selected.map((s) => (
                    <li key={s.id}>
                      <div className="flex justify-between gap-3">
                        <span>{qty[s.id]}x {s.nome}</span>
                        <span className="font-bold">{formatBRL((s.preco_base ?? 0) * qty[s.id])}</span>
                      </div>
                      {instal[s.id] && (
                        <div className="flex justify-between gap-3 text-muted-foreground">
                          <span>Instalação</span>
                          <span>{formatBRL(settings.instalacao_padrao)}</span>
                        </div>
                      )}
                    </li>
                  ))}
                  <li className="flex justify-between gap-3">
                    <span>{modalidade === "retirada" ? "Retirada na oficina" : "Taxa de entrega/deslocamento"}</span>
                    <span className="font-bold">{modalidade === "retirada" ? "Grátis" : formatBRL(locomocao)}</span>
                  </li>
                </ul>
                <div className="mt-3 flex items-end justify-between border-t border-border pt-3">
                  <span className="text-sm text-muted-foreground">Total estimado</span>
                  <span className="text-2xl font-extrabold text-primary">{formatBRL(estimated)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">O profissional pode ajustar itens no local; você verá o recibo final antes de pagar.</p>
              </section>

              <section aria-labelledby="consent" className="space-y-3">
                <h2 id="consent" className="text-lg">Privacidade</h2>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={cPolitica} onCheckedChange={(v) => setCPolitica(v === true)} className="mt-0.5" aria-required />
                  <span>
                    <strong>Obrigatório:</strong> li a{" "}
                    <Link to="/privacidade" className="font-bold text-link underline" target="_blank">Política de Privacidade</Link> e autorizo o uso dos meus dados para atender este pedido.
                  </span>
                </label>
                {fieldErr("politica")}
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={cLocal} onCheckedChange={(v) => setCLocal(v === true)} className="mt-0.5" />
                  <span>
                    Opcional: usar minha localização precisa para enviar o profissional mais próximo.
                    {coords && !cLocal && <span className="block text-xs text-warning">Sem esta opção, sua localização capturada não será salva.</span>}
                  </span>
                </label>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox checked={cOfertas} onCheckedChange={(v) => setCOfertas(v === true)} className="mt-0.5" />
                  <span>Opcional: quero receber ofertas por WhatsApp ou e-mail.</span>
                </label>
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-[5.5rem] z-30 px-3">
        <div className="mx-auto flex max-w-xl items-center gap-3 rounded-[20px] border border-border bg-surface-elevated p-3 shadow-card">
          {step > 0 && (
            <Button variant="surface" onClick={() => setStep(step - 1)} className="shrink-0" aria-label="Voltar ao passo anterior">
              Voltar
            </Button>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{selected.length} {selected.length === 1 ? "item" : "itens"} · {modalidade === "retirada" ? "retirada" : "entrega"}</p>
            <p className="text-lg font-extrabold">{formatBRL(estimated)}</p>
          </div>
          {step < 3 ? (
            <Button onClick={next} className="shrink-0 px-6">
              Continuar
            </Button>
          ) : (
            <Button variant="hero" onClick={submit} disabled={submitting} className="shrink-0 px-6">
              {submitting && <Loader2 className="animate-spin" aria-hidden />}
              Enviar pedido
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
