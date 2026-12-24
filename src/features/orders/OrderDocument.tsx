import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatBRL, formatDateTime } from "@/lib/format";
import { getOrderDocument, saveOrderSignatures } from "./document.functions";
import { SignaturePad } from "./SignaturePad";
import { sameDocumentContent, type Strokes } from "./document-schema";
import { prepareOrderFiles, deliverOrderFile } from "./document-export";

export function OrderDocument({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const get = useServerFn(getOrderDocument);
  const query = useQuery({ queryKey: ["order-document", orderId], queryFn: () => get({ data: { orderId } }), enabled: open });
  return <div className="space-y-3 border-t border-border pt-3">
    <Button variant="outline" className="w-full" onClick={() => setOpen(!open)}>{open ? "Fechar OS" : "OS: assinar e baixar"}</Button>
    {open && query.isPending && <p>Carregando OS…</p>}
    {open && query.isError && <><p>Não foi possível carregar a OS.</p><Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></>}
    {open && query.data && <DocumentEditor key={JSON.stringify(query.data)} data={query.data} />}
  </div>;
}
function DocumentEditor({ data }: { data: Awaited<ReturnType<typeof getOrderDocument>> }) {
  const save = useServerFn(saveOrderSignatures);
  const cache = useQueryClient();
  const [customer, setCustomer] = useState<Strokes>([]);
  const [mechanic, setMechanic] = useState<Strokes>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Awaited<ReturnType<typeof prepareOrderFiles>> | null>(null);
  const [filename, setFilename] = useState("rascunho");
  const latest = data.versions[0];
  const locked = latest && sameDocumentContent(latest.snapshot, data.current);
  async function prepare(version?: typeof latest) {
    setBusy(true); setFiles(null);
    try { setFiles(await prepareOrderFiles(version?.snapshot ?? data.current, version ? { customer: version.customer, mechanic: version.mechanic, signedAt: version.signedAt, version: version.version } : null)); setFilename(version ? `v${version.version}-assinada` : "rascunho"); }
    catch { toast.error("Não foi possível gerar a OS"); } finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <h3 className="font-bold">Ordem de Serviço #{data.current.order.numero}</h3>
    <div className="rounded-xl border border-border p-3 text-sm space-y-1"><p>{data.current.order.customer_nome} · {data.current.mechanicName}</p>{data.current.items.map((i, n) => <p key={n}>{i.quantidade}x {i.descricao} · {formatBRL(i.quantidade * i.valor_unitario)}</p>)}<p>Desconto: {formatBRL(data.current.order.desconto)}</p><p className="font-bold">Total: {formatBRL(data.current.order.total)}</p></div>
    {locked ? <p role="status">Versão atual assinada e bloqueada. Os documentos assinados usam os dados preservados.</p> : <>
      {latest && <p>Os dados mudaram. Assine uma nova versão; as anteriores serão preservadas.</p>}
      <SignaturePad label="Assinatura do cliente" value={customer} onChange={(s) => { setCustomer(s); setConsent(false); }} />
      <SignaturePad label="Assinatura do mecânico" value={mechanic} onChange={(s) => { setMechanic(s); setConsent(false); }} />
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Confirmo que cliente e mecânico assinaram os itens e valores exibidos nesta OS.</label>
      <Button className="w-full" disabled={busy || !consent || !customer.length || !mechanic.length} onClick={async () => {
        setBusy(true); try { await save({ data: { orderId: data.current.order.id, customer, mechanic, snapshot: data.current } }); await cache.invalidateQueries({ queryKey: ["order-document", data.current.order.id] }); toast.success("Versão assinada gravada e bloqueada"); } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível gravar a OS"); } finally { setBusy(false); }
      }}>Gravar OS assinada</Button>
      <p className="text-xs text-muted-foreground">As duas assinaturas são obrigatórias para concluir o atendimento. Cada versão assinada não pode ser alterada nem excluída.</p>
    </>}
    <Button variant="outline" disabled={busy} className="w-full" onClick={() => prepare()}>Preparar rascunho PDF e JPEG</Button>
    <p className="text-xs text-muted-foreground">Rascunhos não incluem assinaturas nem datas de assinatura e não valem como comprovante.</p>
    {data.versions.map((v) => <div key={v.id} className="space-y-2 rounded-xl border border-border p-3"><p className="font-semibold">OS assinada · Versão {v.version}</p><p className="text-xs">Cliente · Assinado em {formatDateTime(v.signedAt)}</p><p className="text-xs">Mecânico · Assinado em {formatDateTime(v.signedAt)}</p><Button variant="outline" className="w-full" disabled={busy} onClick={() => prepare(v)}>Preparar versão {v.version} assinada</Button></div>)}
    {busy && <p role="status">Preparando…</p>}
    {files && <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <Button onClick={() => deliverOrderFile(files.pdf, `OS-${data.current.order.numero}-${filename}.pdf`)}>Baixar PDF</Button>
      {files.jpegs.map((blob, i) => <Button variant="outline" key={i} onClick={() => deliverOrderFile(blob, `OS-${data.current.order.numero}-${filename}-${i + 1}.jpeg`)}>Baixar JPEG{files.jpegs.length > 1 ? ` (${i + 1})` : ""}</Button>)}
    </div>}
  </div>;
}
