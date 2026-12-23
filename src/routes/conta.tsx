import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { PasswordForm } from "@/features/account/PasswordForm";
import { useSession } from "@/hooks/use-session";
import { getSavedCustomer, saveCustomer, getSavedVehicles, removeVehicle, clearCookiePrefs, type SavedVehicle } from "@/lib/local-store";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Conta | Kinho Mecânica" },
      { name: "description", content: "Seus dados, veículos salvos e acesso à área do mecânico e do administrador." },
      { property: "og:title", content: "Conta | Kinho Mecânica" },
      { property: "og:description", content: "Seus dados, veículos salvos e acesso à área do mecânico e do administrador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { user, isAdmin, isMechanic, loading } = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [c, setC] = useState({ nome: "", telefone: "" });
  const [vs, setVs] = useState<SavedVehicle[]>([]);
  useEffect(() => { setC(getSavedCustomer() ?? { nome: "", telefone: "" }); setVs(getSavedVehicles()); }, []);

  async function sair() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const link = "tap flex min-h-12 items-center rounded-xl border border-border bg-surface px-4 font-semibold";
  return (
    <main className="pb-6">
      <PageHeader title="Conta" back={false} subtitle={user?.email ?? "Dados salvos neste aparelho"} />
      <div className="space-y-6 px-4">
        <section className="space-y-2">
          <h2 className="text-lg">Meus dados</h2>
          <Input placeholder="Nome" value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} />
          <Input placeholder="WhatsApp" value={c.telefone} onChange={(e) => setC({ ...c, telefone: e.target.value })} />
          <Button className="w-full" onClick={() => { saveCustomer(c); toast.success("Dados salvos"); }}>Salvar</Button>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg">Meus veículos</h2>
          {vs.length === 0 && <p className="text-sm text-muted-foreground">Nenhum veículo salvo ainda. Eles aparecem aqui após o primeiro pedido.</p>}
          {vs.map((v, i) => (
            <div key={i} className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm">
              <span>{v.marca} {v.modelo} {v.placa && "· " + v.placa}</span>
              <button className="text-destructive" onClick={() => { removeVehicle(i); setVs(getSavedVehicles()); }}>Remover</button>
            </div>
          ))}
        </section>
        <section className="space-y-2">
          <h2 className="text-lg">Atalhos</h2>
          <Link to="/guia" className={link}>Como usar o app</Link>
          <Link to="/visita" className={link}>Agendar visita técnica</Link>
          <Link to="/pedidos" className={link}>Meus pedidos</Link>
          {isAdmin && <Link to="/admin" className={link}>Painel administrativo</Link>}
          {isMechanic && <Link to="/mecanico" className={link}>Painel do mecânico</Link>}
          {user && !isMechanic && !isAdmin && <Link to="/mecanico" className={link}>Seja mecânico parceiro</Link>}
        </section>
        <section className="space-y-2">
          <h2 className="text-lg">Privacidade</h2>
          <Link to="/meus-dados" className={link}>Meus dados (LGPD)</Link>
          <Link to="/privacidade" className={link}>Política de privacidade</Link>
          <Link to="/termos" className={link}>Termos de uso</Link>
          <button className={link + " w-full"} onClick={() => { clearCookiePrefs(); toast("Escolha seus cookies novamente"); }}>Preferências de cookies</button>
        </section>
        {user && <section className="space-y-3"><h2 className="text-lg">Alterar senha</h2><p className="text-sm text-muted-foreground">Se você entra pelo Google e ainda não tem senha, use Esqueci a senha na tela de entrada para definir uma.</p><PasswordForm /></section>}
        {!loading && (user
          ? <Button variant="outline" className="w-full" onClick={sair}>Sair da conta</Button>
          : <Link to="/auth" className={link + " justify-center"}>Entrar (mecânico / equipe)</Link>)}
      </div>
    </main>
  );
}
