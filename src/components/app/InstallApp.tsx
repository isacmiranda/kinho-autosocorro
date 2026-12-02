import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setDismissed(sessionStorage.getItem("kinho-install-dismissed") === "1");
    const before = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt); };
    const after = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", after);
    return () => { window.removeEventListener("beforeinstallprompt", before); window.removeEventListener("appinstalled", after); };
  }, []);
  if (installed || dismissed) return null;
  async function install() {
    if (!prompt) { setHelp(true); return; }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    setPrompt(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }
  return <>
    <div className="mx-auto flex max-w-xl items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2">
      <Button size="sm" variant="ghost" onClick={install}><Download className="h-4 w-4" />Instalar Kinho Mecânica</Button>
      <Button size="icon" variant="ghost" aria-label="Dispensar instalação" onClick={() => { sessionStorage.setItem("kinho-install-dismissed", "1"); setDismissed(true); }}><X className="h-4 w-4" /></Button>
    </div>
    <Dialog open={help} onOpenChange={setHelp}><DialogContent>
      <DialogTitle>Kinho Mecânica no celular</DialogTitle>
      <DialogDescription>Abra este endereço no navegador do celular. No iPhone, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial.</DialogDescription>
      <Share className="h-6 w-6 text-primary" />
    </DialogContent></Dialog>
  </>;
}