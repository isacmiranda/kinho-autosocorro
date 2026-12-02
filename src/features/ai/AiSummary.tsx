import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { summarizeOrder } from "./summary.functions";
import type { AiResumo } from "./types";

const URG = { baixa: "Urgência baixa", media: "Urgência média", alta: "Urgência alta" } as const;

export function AiSummary({ orderId, initial, hasProblem }: { orderId: string; initial: unknown; hasProblem: boolean }) {
  const [r, setR] = useState<AiResumo | null>((initial as AiResumo | null) ?? null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = useServerFn(summarizeOrder);
  if (!r && !hasProblem) return null;
  if (!r) {
    return (
      <div className="space-y-1">
        <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={async () => {
          setBusy(true); setErr(null);
          try {
            const res = await run({ data: { orderId } });
            if (res.resumo) setR(res.resumo); else setErr(res.error);
          } catch { setErr("Não foi possível gerar o resumo"); }
          setBusy(false);
        }}>{busy ? "Analisando relato e fotos…" : "Resumo com IA"}</Button>
        {err && <p className="text-xs text-destructive">{err}</p>}
      </div>
    );
  }
  return (
    <div className="space-y-1.5 border-l-2 border-primary py-2 pl-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-primary">Dica da IA</p>
        <span className={r.urgencia === "alta" ? "text-xs font-bold text-destructive" : "text-xs text-muted-foreground"}>{URG[r.urgencia] ?? ""}</span>
      </div>
      <p>{r.resumo}</p>
      <p><span className="font-semibold">Causa provável:</span> {r.causa_provavel}</p>
      {r.ferramentas.length > 0 && <p><span className="font-semibold">Levar:</span> {r.ferramentas.join(", ")}</p>}
      {r.alertas && <p className="text-destructive">⚠ {r.alertas}</p>}
      <p className="text-xs text-muted-foreground">Hipóteses da IA, sujeitas à avaliação presencial do mecânico.</p>
    </div>
  );
}
