import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getOrderDocument, saveOrderSignatures } from "./document.functions";
import { SignaturePad } from "./SignaturePad";
import { strokeSchema, type Strokes } from "./document-schema";
import { prepareOrderFiles, deliverOrderFile } from "./document-export";

export function OrderDocument({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const get = useServerFn(getOrderDocument);
  const query = useQuery({ queryKey: ["order-document", orderId], queryFn: () => get({ data: { orderId } }), enabled: open });
  return <div className="space-y-3 border-t border-border pt-3">
    <Button variant="outline" className="w-full" onClick={() => setOpen(!open)}>{open ? "Fechar OS" : "OS: assinar e baixar"}</Button>
    {open && query.isPending && <p>Carregando OS…</p>}
    {open && query.isError && <><p>Não foi possível carregar a OS.</p><Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></>}
    {open && query.data && <DocumentEditor key={orderId} data={query.data} />}
  </div>;
}
function DocumentEditor({ data }: { data: Awaited<ReturnType<typeof getOrderDocument>> }) {
  const save = useServerFn(saveOrderSignatures);
  const [customer, setCustomer] = useState<Strokes>(() => strokeSchema.safeParse(data.signatures?.customer_strokes).data ?? []);
  const [mechanic, setMechanic] = useState<Strokes>(() => strokeSchema.safeParse(data.signatures?.mechanic_strokes).data ?? []);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Awaited<ReturnType<typeof prepareOrderFiles>> | null>(null);
  const [signedAt, setSignedAt] = useState(data.signatures?.signed_at ?? null);
  function change(set: (s: Strokes) => void, value: Strokes) { set(value); setFiles(null); setConsent(false); }
  return <div className="space-y-3">
    <h3 className="font-bold">Ordem de Serviço #{data.order.numero}</h3>
    <SignaturePad label="Assinatura do cliente" value={customer} onChange={(s) => change(setCustomer, s)} />
    <SignaturePad label="Assinatura do mecânico" value={mechanic} onChange={(s) => change(setMechanic, s)} />
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Confirmo que as assinaturas foram feitas pelos titulares e autorizadas para esta OS.</label>
    <Button variant="outline" disabled={busy || !consent} onClick={async () => {
      setBusy(true); try { await save({ data: { orderId: data.order.id, customer, mechanic } }); setSignedAt(new Date().toISOString()); setFiles(null); toast.success("Assinaturas salvas"); } catch { toast.error("Não foi possível salvar as assinaturas"); } finally { setBusy(false); }
    }}>Salvar assinaturas</Button>
    <p className="text-xs text-muted-foreground">Salve as assinaturas para mantê-las no chamado. Sem assinatura, a OS terá linhas em branco. O documento mostra o valor deste chamado, não o faturamento da empresa.</p>
    <Button disabled={busy || ((customer.length > 0 || mechanic.length > 0) && !consent)} className="w-full" onClick={async () => {
      setBusy(true); try { setFiles(await prepareOrderFiles({ ...data, signatures: signedAt ? { customer_strokes: customer, mechanic_strokes: mechanic, signed_at: signedAt } : null }, customer, mechanic)); } catch { toast.error("Não foi possível gerar a OS"); } finally { setBusy(false); }
    }}>{busy ? "Preparando…" : "Preparar PDF e JPEG"}</Button>
    {files && <div className="grid grid-cols-2 gap-2">
      <Button onClick={() => deliverOrderFile(files.pdf, `OS-${data.order.numero}.pdf`)}>Baixar PDF</Button>
      {files.jpegs.map((blob, i) => <Button variant="outline" key={i} onClick={() => deliverOrderFile(blob, `OS-${data.order.numero}-${i + 1}.jpeg`)}>Baixar JPEG{files.jpegs.length > 1 ? ` (${i + 1})` : ""}</Button>)}
    </div>}
  </div>;
}
