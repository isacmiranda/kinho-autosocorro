import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app/PageHeader";
import { PasswordForm } from "@/features/account/PasswordForm";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Recuperar senha | Kinho Mecânica" },
    { name: "description", content: "Defina uma nova senha para sua conta Kinho Mecânica com o link enviado por e-mail." },
    { property: "og:title", content: "Recuperar senha | Kinho Mecânica" },
    { property: "og:description", content: "Recuperação segura de acesso à sua conta." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: ResetPage,
});
function ResetPage() {
  const [state, setState] = useState<"loading" | "ready" | "invalid" | "done">("loading");
  useEffect(() => {
    let alive = true;
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (alive && event === "PASSWORD_RECOVERY" && session) setState("ready");
    });
    void supabase.auth.getSession().then(({ data: session }) => {
      if (alive) setState((previous) => previous === "ready" ? previous : recovery && session.session ? "ready" : "invalid");
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);
  return <main><PageHeader title="Recuperar senha" subtitle="Acesso seguro à sua conta" /><div className="space-y-4 px-4">
    {state === "loading" && <p>Verificando o link…</p>}
    {state === "ready" && <PasswordForm recovery onDone={() => setState("done")} />}
    {state === "invalid" && <p>Link inválido ou expirado. Volte para Entrar e use “Esqueci a senha” para receber um novo link.</p>}
    {state === "done" && <p role="status">Sua senha foi atualizada. Você já pode acessar sua conta.</p>}
    <Link to={state === "done" ? "/conta" : "/auth"} className="block font-bold text-primary underline">{state === "done" ? "Ir para minha conta" : "Voltar para Entrar"}</Link>
  </div></main>;
}
