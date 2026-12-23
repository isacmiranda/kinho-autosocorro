import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Strokes } from "./document-schema";

export function paintStrokes(ctx: CanvasRenderingContext2D, strokes: Strokes, x: number, y: number, width: number, height: number) {
  ctx.save(); ctx.strokeStyle = "#161616"; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const stroke of strokes) { ctx.beginPath(); stroke.forEach((p, i) => i ? ctx.lineTo(x + p.x * width, y + p.y * height) : ctx.moveTo(x + p.x * width, y + p.y * height)); ctx.stroke(); }
  ctx.restore();
}
export function SignaturePad({ label, value, onChange }: { label: string; value: Strokes; onChange: (value: Strokes) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Strokes[number] | null>(null);
  useEffect(() => { const ctx = ref.current?.getContext("2d"); if (ctx) { ctx.clearRect(0, 0, 600, 180); paintStrokes(ctx, value, 0, 0, 600, 180); } }, [value]);
  function point(e: React.PointerEvent<HTMLCanvasElement>) { const r = e.currentTarget.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; }
  function finish(e: React.PointerEvent<HTMLCanvasElement>) { if (stroke.current) { if (stroke.current.length > 1) onChange([...value, stroke.current].slice(-100)); stroke.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } }
  return <div className="space-y-2"><p className="font-semibold">{label}</p><p className="text-xs text-muted-foreground">Assine com o dedo ou mouse. Você também pode baixar com a linha em branco.</p>
    <canvas ref={ref} width={600} height={180} aria-label={label} className="w-full rounded-xl border border-border bg-white" style={{ touchAction: "none" }}
      onPointerDown={(e) => { if (value.length >= 100) return; e.currentTarget.setPointerCapture(e.pointerId); stroke.current = [point(e)]; }}
      onPointerMove={(e) => { if (!stroke.current || stroke.current.length >= 2000) return; stroke.current.push(point(e)); const ctx = e.currentTarget.getContext("2d"); if (ctx) { ctx.clearRect(0, 0, 600, 180); paintStrokes(ctx, [...value, stroke.current], 0, 0, 600, 180); } }}
      onPointerUp={finish} onPointerCancel={finish} />
    <Button type="button" size="sm" variant="outline" onClick={() => onChange([])}>Limpar {label.toLowerCase()}</Button>
  </div>;
}
