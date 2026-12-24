import { logoUrl } from "@/components/app/Logo";
import { formatBRL, formatDateTime, orderNumber } from "@/lib/format";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL } from "./types";
import { DRAFT_MARK, type DocumentSnapshot } from "./document-schema";
import type { Strokes } from "./document-schema";
import { paintStrokes } from "./SignaturePad";

export async function prepareOrderFiles(data: DocumentSnapshot, signed: { customer: Strokes; mechanic: Strokes; signedAt: string; version: number } | null = null) {
  const customer = signed?.customer ?? [];
  const mechanic = signed?.mechanic ?? [];
  const pages: HTMLCanvasElement[] = [];
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let y = 0;
  const width = 1120, height = 1584, margin = 70;
  function newPage() {
    canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
    ctx = canvas.getContext("2d")!; ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, width, height); ctx.fillStyle = "#161616";
    y = margin; pages.push(canvas);
  }
  newPage();
  try { const image = new Image(); image.crossOrigin = "anonymous"; image.src = logoUrl; await image.decode(); ctx!.drawImage(image, margin, y, 100, 100); } catch { /* Brand name below remains visible when the logo is unavailable. */ }
  ctx!.font = "bold 38px Arial"; ctx!.fillText("Kinho Mecânica", margin + 125, y + 40);
  ctx!.font = "24px Arial"; ctx!.fillText(`Ordem de Serviço ${orderNumber(data.order.numero)}`, margin + 125, y + 80); y += 145;
  function line(text: string, bold = false) {
    ctx.font = `${bold ? "bold " : ""}24px Arial`;
    for (const paragraph of text.split("\n")) {
      let current = "";
      for (const word of paragraph.split(/\s+/)) {
        // Split very long tokens instead of clipping addresses or descriptions.
        const pieces = word.match(/.{1,55}/g) ?? [""];
        for (const piece of pieces) { const next = current ? `${current} ${piece}` : piece;
          if (ctx.measureText(next).width > width - margin * 2 && current) { draw(current); current = piece; } else current = next;
        }
      }
      draw(current);
    }
    function draw(t: string) { if (y > height - margin - 40) { newPage(); ctx.font = `${bold ? "bold " : ""}24px Arial`; } ctx.fillText(t, margin, y); y += 34; }
  }
  const o = data.order;
  line(`Criado: ${formatDateTime(o.created_at)}`);
  line(signed ? `OS assinada · Versão ${signed.version}` : `Situação: ${STATUS_LABEL[o.status]}`);
  line(o.modalidade === "retirada" ? "Modalidade: Retirada na oficina" : "Modalidade: Entrega / atendimento no local", true);
  if (o.agendado_para) line(`Agendado: ${formatDateTime(o.agendado_para)}`);
  line(`Cliente: ${o.customer_nome} · ${o.customer_telefone}`);
  const v = o.veiculo;
  line(`Veículo: ${[v.marca, v.modelo, v.placa].filter(Boolean).join(" · ")}`);
  line(`Endereço: ${o.endereco ?? "Não informado"}`);
  line(`Mecânico: ${data.mechanicName}`);
  if (o.descricao_problema) { y += 15; line("Relato do cliente", true); line(o.descricao_problema); }
  y += 20; line("Serviços e produtos", true);
  if (!data.items.length) line("Itens não discriminados neste chamado. Consulte o total acordado.");
  for (const i of data.items) { line(`${i.quantidade}x ${i.descricao} — ${formatBRL(i.valor_unitario * i.quantidade)}`); if (i.detalhe) line(i.detalhe); }
  line(`Subtotal: ${formatBRL(o.subtotal)}`);
  if (o.desconto) line(`Desconto: ${formatBRL(o.desconto)}${o.desconto_motivo ? ` · ${o.desconto_motivo}` : ""}`);
  y += 15; line(`Total do chamado: ${formatBRL(o.total)}`, true);
  line(`${PAYMENT_LABEL[o.forma_pagamento]} · ${PAYMENT_STATUS_LABEL[o.status_pagamento]}`);
  if (y + 440 > height - margin) newPage();
  y += 30; line("Assinaturas", true);
  const signedAt = signed ? formatDateTime(signed.signedAt) : null;
  for (const [label, strokes] of [["Cliente", customer], ["Mecânico", mechanic]] as const) {
    paintStrokes(ctx!, strokes, margin, y, 800, 115); y += 125;
    ctx!.beginPath(); ctx!.moveTo(margin, y); ctx!.lineTo(width - margin, y); ctx!.stroke(); y += 30; line(strokes.length && signedAt ? `${label} · Data: ${signedAt}` : label); y += 10;
  }
  ctx!.font = "18px Arial"; ctx!.fillText("Registro de atendimento. Não substitui documento fiscal.", margin, height - 40);
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const jpegs: Blob[] = [];
  for (const page of pages) {
    if (!signed) {
      const c = page.getContext("2d")!; c.save(); c.fillStyle = "#ffffff"; c.fillRect(0, height - 66, width, 66); c.fillStyle = "#9a3412"; c.font = "bold 26px Arial"; c.textAlign = "center"; c.fillText(DRAFT_MARK, width / 2, height - 28); c.restore();
    }
    const blob = await new Promise<Blob>((resolve, reject) => page.toBlob((b) => b ? resolve(b) : reject(new Error("Não foi possível gerar a imagem")), "image/jpeg", 0.92));
    jpegs.push(blob);
    const image = await pdf.embedJpg(await blob.arrayBuffer()); const p = pdf.addPage([595.28, 841.89]); p.drawImage(image, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  const bytes = await pdf.save();
  return { pdf: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), jpegs };
}
export async function deliverOrderFile(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
