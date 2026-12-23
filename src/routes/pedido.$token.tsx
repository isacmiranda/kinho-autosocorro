import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Loader2, MessageCircle, Phone, Share2, Star, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState, ErrorState } from "@/components/app/StateViews";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { orderQuery } from "@/features/orders/queries";
import { settingsQuery } from "@/features/catalog/queries";
import { cancelOrderFn, confirmProofFn, createProofUploadFn, submitReviewFn } from "@/features/orders/orders.functions";
import { FULFILLMENT_LABEL, ORDER_TIMELINE, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL } from "@/features/orders/types";
import { buildPixPayload } from "@/lib/pix";
import { formatBRL, formatDateTime, orderNumber, whatsappLink } from "@/lib/format";
import { stripExifAndResize } from "@/lib/image";
import { addLocalOrder } from "@/lib/local-store";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { PhotoGallery } from "@/components/app/PhotoGallery";

export const Route = createFileRoute("/pedido/$token")({
  head: () => ({
    meta: [
      { title: "Acompanhar pedido | Kinho Mecânica" },
      { name: "description", content: "Acompanhe seu atendimento em tempo real, pague com Pix e veja o recibo." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Acompanhar pedido Kinho" },
      { property: "og:description", content: "Status do atendimento, Pix e recibo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(orderQuery(params.token)),
      context.queryClient.ensureQueryData(settingsQuery),
    ]),
  errorComponent: ({ reset }) => (
    <div className="p-4"><ErrorState text="Não foi possível carregar o pedido." onRetry={reset} /></div>
  ),
  notFoundComponent: () => <div className="p-4"><EmptyState title="Pedido não encontrado" /></div>,
  component: PedidoPage,
});

function PedidoPage() {
  const { token } = Route.useParams();
  const { data: order } = useSuspenseQuery(orderQuery(token));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["order", token] });

  useEffect(() => {
    if (order) addLocalOrder({ token, numero: order.numero, createdAt: order.created_at });
  }, [order, token]);

  if (!order) {
    return (
      <main>
        <PageHeader title="Pedido" />
        <div className="p-4"><EmptyState title="Pedido não encontrado" text="O link pode ter expirado." /></div>
      </main>
    );
  }

  const cancelled = order.status === "cancelado";
  const timeline = order.modalidade === "retirada" ? ORDER_TIMELINE.filter((t) => !["a_caminho", "no_local"].includes(t.status)) : ORDER_TIMELINE;
  const currentIdx = timeline.findIndex((t) => t.status === order.status);

  return (
    <main className="space-y-4 pb-6">
      <PageHeader title={`Pedido ${orderNumber(order.numero)}`} subtitle={STATUS_LABEL[order.status]} />
      <div className="space-y-4 px-4">
        <section className="rounded-2xl border border-border bg-surface p-4"><p className="font-bold text-primary">{FULFILLMENT_LABEL[order.modalidade]}</p><p className="text-sm">{order.endereco}</p>{order.agendado_para && <p className="text-sm">Agendado: {formatDateTime(order.agendado_para)}</p>}</section>
        {/* Timeline */}
        <section className="rounded-2xl border border-border bg-surface p-4" aria-label="Andamento">
          {cancelled ? (
            <p className="font-bold text-destructive">Pedido cancelado.</p>
          ) : (
            <ol className="space-y-3">
              {timeline.map((t, i) => {
                const ev = order.events.find((e) => e.status === t.status);
                const done = i <= currentIdx || (order.status === "fila_admin" && i <= 1);
                return (
                  <li key={t.status} className="flex items-center gap-3">
                    <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border", done ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>
                      {done ? <Check className="h-4 w-4" aria-hidden /> : <span className="text-xs">{i + 1}</span>}
                    </span>
                    <span className={cn("flex-1 text-sm", done ? "font-bold" : "text-muted-foreground")}>{t.label}</span>
                    {ev && <span className="text-xs text-muted-foreground">{formatDateTime(ev.at)}</span>}
                  </li>
                );
              })}
            </ol>
          )}
          {order.status === "fila_admin" && (
            <p className="mt-3 text-sm text-muted-foreground">Estamos acionando um profissional pelo plantão. Você pode falar com a gente no WhatsApp.</p>
          )}
        </section>

        {/* Mechanic */}
        {order.mechanic && (
          <section className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-muted text-xl font-extrabold">
              {order.mechanic.foto_url ? <img src={order.mechanic.foto_url} alt="" className="h-full w-full object-cover" /> : order.mechanic.nome[0]}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{order.mechanic.nome}</p>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star className="h-4 w-4 fill-primary text-primary" aria-hidden />
                {order.mechanic.rating_count ? order.mechanic.rating_avg.toFixed(1) : "Novo"} ({order.mechanic.rating_count})
              </p>
            </div>
            {order.mechanic.telefone && (
              <div className="flex gap-2">
                <a href={`tel:${order.mechanic.telefone}`} aria-label="Ligar" className="tap flex h-11 w-11 items-center justify-center rounded-xl border border-border"><Phone className="h-5 w-5" /></a>
                <a href={whatsappLink(order.mechanic.telefone, `Olá, sou ${order.customer_nome} do pedido ${orderNumber(order.numero)}`)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="tap flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><MessageCircle className="h-5 w-5" /></a>
              </div>
            )}
          </section>
        )}

        {order.forma_pagamento === "pix" && !cancelled && order.status_pagamento !== "pago" && (
          <PixBox token={token} total={order.total} numero={order.numero} hasProof={order.tem_comprovante} settings={settings} onDone={refresh} />
        )}

        {order.forma_pagamento !== "pix" && !cancelled && order.status_pagamento !== "pago" && <section className="rounded-2xl border border-border bg-surface p-4"><h2 className="text-lg">Pagamento no local</h2><p>Você pagará {order.modalidade === "retirada" ? "na retirada" : "na entrega / atendimento"} com {order.forma_pagamento === "cartao_local" ? "cartão na maquininha" : "dinheiro"}. A equipe confirma o recebimento no app.</p></section>}
        <PhotoGallery urls={order.fotos_urls} />
        <Receipt order={order} settings={settings} />

        {order.status === "concluido" && !order.review && <ReviewBox token={token} onDone={refresh} />}
        {order.review && (
          <p className="rounded-2xl border border-border bg-surface p-4 text-sm">Sua avaliação: {"★".repeat(order.review.nota)}{order.review.comentario ? ` — ${order.review.comentario}` : ""}</p>
        )}

        {["solicitado", "procurando", "fila_admin"].includes(order.status) && <CancelButton token={token} onDone={refresh} />}

        <a href={whatsappLink(settings.whatsapp_plantao, `Olá! Sobre o pedido ${orderNumber(order.numero)}`)} target="_blank" rel="noreferrer" className="tap flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border font-bold">
          <MessageCircle className="h-5 w-5" aria-hidden /> Falar com a Kinho no WhatsApp
        </a>
        <Link to="/pedidos" className="block text-center text-sm font-bold text-link underline">Ver todos os meus pedidos</Link>
      </div>
    </main>
  );
}

type Settings = ReturnType<typeof useSuspenseQuery<Awaited<ReturnType<NonNullable<typeof settingsQuery.queryFn>>>>>["data"];

function PixBox({ token, total, numero, hasProof, settings, onDone }: { token: string; total: number; numero: number; hasProof: boolean; settings: Settings; onDone: () => void }) {
  const payload = useMemo(
    () => buildPixPayload({ chave: settings.pix.chave, beneficiario: settings.pix.beneficiario, cidade: settings.pix.cidade, valor: total, txid: `KINHO${numero}` }),
    [settings, total, numero],
  );
  const createUpload = useServerFn(createProofUploadFn);
  const confirm = useServerFn(confirmProofFn);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    try {
      const blob = await stripExifAndResize(file);
      const { path, token: up } = await createUpload({ data: { token } });
      const { error } = await supabase.storage.from("pedidos").uploadToSignedUrl(path, up, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      await confirm({ data: { token, path } });
      toast.success("Comprovante enviado!");
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao enviar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-primary/50 bg-surface p-4" aria-label="Pagamento Pix">
      <h2 className="text-lg">Pague com Pix</h2>
      <p className="text-3xl font-extrabold text-primary">{formatBRL(total)}</p>
      <div className="mx-auto w-fit rounded-xl bg-[hsl(0_0%_100%)] p-3"><QRCodeSVG value={payload} size={200} /></div>
      <p className="text-xs text-muted-foreground">Beneficiário: {settings.pix.beneficiario} · {settings.pix.banco}</p>
      <Button className="w-full" onClick={() => navigator.clipboard.writeText(payload).then(() => toast.success("Código Pix copiado"))}>
        <Copy aria-hidden /> Copiar código Pix
      </Button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <Button variant="surface" className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
        {busy ? <Loader2 className="animate-spin" /> : <Upload aria-hidden />} {hasProof ? "Enviar outro comprovante" : "Enviar comprovante"}
      </Button>
      <a className="block text-center text-sm font-bold text-link underline" target="_blank" rel="noreferrer" href={whatsappLink(settings.whatsapp_plantao, `Olá! Paguei o Pix do pedido ${orderNumber(numero)} (${formatBRL(total)}). Segue comprovante.`)}>
        Enviar comprovante pelo WhatsApp
      </a>
    </section>
  );
}

function Receipt({ order, settings }: { order: NonNullable<Awaited<ReturnType<NonNullable<ReturnType<typeof orderQuery>["queryFn"]>>>>; settings: Settings }) {
  const text = [
    `${settings.nome_negocio} — Pedido ${orderNumber(order.numero)}`,
    FULFILLMENT_LABEL[order.modalidade],
    ...order.items.map((i) => `${i.quantidade}x ${i.descricao}: ${formatBRL(i.quantidade * i.valor_unitario)}`),
    order.desconto ? `Desconto: -${formatBRL(order.desconto)}` : "",
    `Total: ${formatBRL(order.total)} (${PAYMENT_LABEL[order.forma_pagamento]} · ${PAYMENT_STATUS_LABEL[order.status_pagamento]})`,
  ].filter(Boolean).join("\n");
  async function share() {
    if (navigator.share) await navigator.share({ title: "Recibo Kinho", text }).catch(() => {});
    else { await navigator.clipboard.writeText(text); toast.success("Recibo copiado"); }
  }
  return (
    <section className="rounded-2xl border border-border bg-surface p-4" aria-label="Recibo">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg">Recibo</h2>
        <button type="button" onClick={share} className="tap flex items-center gap-1 text-sm font-bold text-link"><Share2 className="h-4 w-4" /> Compartilhar</button>
      </div>
      <p className="mb-3 text-sm font-semibold">{FULFILLMENT_LABEL[order.modalidade]}</p>
      <ul className="space-y-2 text-sm">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span>{i.quantidade}x {i.descricao}{i.detalhe ? <span className="block text-xs text-muted-foreground">{i.detalhe}</span> : null}</span>
            <span className="font-bold">{formatBRL(i.quantidade * i.valor_unitario)}</span>
          </li>
        ))}
        {order.desconto > 0 && <li className="flex justify-between"><span>Desconto {order.desconto_motivo ?? ""}</span><span>-{formatBRL(order.desconto)}</span></li>}
      </ul>
      <div className="mt-3 flex justify-between border-t border-border pt-3 text-lg font-extrabold"><span>Total</span><span>{formatBRL(order.total)}</span></div>
      <p className="mt-1 text-xs text-muted-foreground">{PAYMENT_LABEL[order.forma_pagamento]} · {PAYMENT_STATUS_LABEL[order.status_pagamento]}{order.troco_para ? ` · troco para ${formatBRL(order.troco_para)}` : ""}</p>
      <p className="text-xs text-muted-foreground">Criado em {formatDateTime(order.created_at)}</p>
    </section>
  );
}

function ReviewBox({ token, onDone }: { token: string; onDone: () => void }) {
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [busy, setBusy] = useState(false);
  const send = useServerFn(submitReviewFn);
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <h2 className="text-lg">Como foi o atendimento?</h2>
      <div className="flex gap-1" role="radiogroup" aria-label="Nota">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} estrelas`} onClick={() => setNota(n)} className="tap p-1">
            <Star className={cn("h-8 w-8", n <= nota ? "fill-primary text-primary" : "text-muted-foreground")} />
          </button>
        ))}
      </div>
      <Textarea value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} placeholder="Comentário (opcional)" />
      <Button className="w-full" disabled={!nota || busy} onClick={async () => {
        setBusy(true);
        try { await send({ data: { token, nota, comentario } }); toast.success("Obrigado pela avaliação!"); onDone(); }
        catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); } finally { setBusy(false); }
      }}>Enviar avaliação</Button>
    </section>
  );
}

function CancelButton({ token, onDone }: { token: string; onDone: () => void }) {
  const cancel = useServerFn(cancelOrderFn);
  const router = useRouter();
  return (
    <Button variant="surface" className="w-full text-destructive" onClick={async () => {
      if (!confirm("Cancelar este pedido?")) return;
      try { await cancel({ data: { token } }); toast.success("Pedido cancelado"); onDone(); router.invalidate(); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); }
    }}><X aria-hidden /> Cancelar pedido</Button>
  );
}
