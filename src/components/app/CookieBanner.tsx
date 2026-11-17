import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getCookiePrefs, setCookiePrefs } from "@/lib/local-store";

export function CookieBanner() {
  const [show, setShow] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const sync = () => {
      const p = getCookiePrefs();
      setShow(!p);
      setAnalytics(p?.analytics ?? false);
      setMarketing(p?.marketing ?? false);
    };
    sync();
    window.addEventListener("kinho:cookies", sync);
    return () => window.removeEventListener("kinho:cookies", sync);
  }, []);

  if (!show) return null;
  return (
    <div role="dialog" aria-label="Preferências de cookies" className="fixed inset-x-0 bottom-24 z-40 px-3">
      <div className="mx-auto max-w-xl rounded-[20px] border border-border bg-surface-elevated p-4 shadow-card">
        <p className="text-sm">
          Usamos apenas cookies essenciais para o app funcionar. Analytics e marketing só com a sua permissão.{" "}
          <Link to="/cookies" className="font-semibold text-link underline">Saiba mais</Link>
        </p>
        {custom && (
          <div className="mt-3 space-y-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Essenciais (sempre ativos)</span>
              <Switch checked disabled aria-label="Essenciais" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Analytics</span>
              <Switch checked={analytics} onCheckedChange={setAnalytics} aria-label="Analytics" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Marketing</span>
              <Switch checked={marketing} onCheckedChange={setMarketing} aria-label="Marketing" />
            </label>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="surface" size="sm" className="h-11" onClick={() => setCookiePrefs({ analytics: false, marketing: false })}>
            Só essenciais
          </Button>
          {custom ? (
            <Button size="sm" className="h-11" onClick={() => setCookiePrefs({ analytics, marketing })}>
              Salvar escolha
            </Button>
          ) : (
            <Button size="sm" className="h-11" onClick={() => setCookiePrefs({ analytics: true, marketing: true })}>
              Aceitar todos
            </Button>
          )}
        </div>
        {!custom && (
          <button className="tap mt-2 min-h-10 w-full text-sm font-semibold text-link" onClick={() => setCustom(true)}>
            Personalizar
          </button>
        )}
      </div>
    </div>
  );
}
