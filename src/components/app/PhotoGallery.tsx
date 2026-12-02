import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function PhotoGallery({ urls }: { urls: string[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  if (!urls.length) return null;
  return <section aria-label="Fotos do veículo" className="space-y-2">
    <h3 className="text-sm font-semibold">Fotos do veículo</h3>
    <div className="grid grid-cols-3 gap-2">{urls.map((url, index) => <Button key={url} variant="outline" className="h-auto aspect-square overflow-hidden p-0" aria-label={`Ampliar foto ${index + 1}`} onClick={() => setSelected(url)}><img src={url} alt={`Foto ${index + 1} do veículo`} className="h-full w-full object-cover" /></Button>)}</div>
    <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}><DialogContent><DialogTitle>Foto do veículo</DialogTitle>{selected && <img src={selected} alt="Foto ampliada do veículo" className="max-h-[70dvh] w-full object-contain" />}</DialogContent></Dialog>
  </section>;
}