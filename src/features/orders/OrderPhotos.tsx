import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhotoGallery } from "@/components/app/PhotoGallery";
import { getStaffOrderPhotos } from "./photos.functions";

export function OrderPhotos({ orderId, count }: { orderId: string; count: number }) {
  const run = useServerFn(getStaffOrderPhotos);
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!count) return null;
  return <div className="space-y-2"><Button variant="outline" size="sm" disabled={busy} onClick={async () => {
    setBusy(true); setError("");
    try { setUrls(await run({ data: { orderId } })); } catch { setError("Não foi possível abrir as fotos. Tente novamente."); }
    finally { setBusy(false); }
  }}><Camera className="h-4 w-4" />{busy ? "Abrindo…" : `Ver fotos (${count})`}</Button>
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}<PhotoGallery urls={urls} />
  </div>;
}