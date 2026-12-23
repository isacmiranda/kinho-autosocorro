import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar | Kinho Mecânica" },
      { name: "description", content: "Acesso para mecânicos, administradores e clientes da Kinho Mecânica." },
      { property: "og:title", content: "Entrar | Kinho Mecânica" },
      { property: "og:description", content: "Acesso para mecânicos, administradores e clientes da Kinho Mecânica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"entrar" | "cadastrar" | "recuperar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "recuperar") {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) toast.error("Não foi possível enviar o link. Tente novamente mais tarde.");
        else toast.success("Se esse e-mail tiver uma conta, você receberá um link para recuperar a senha. Confira também o spam.");
      } catch { toast.error("Não foi possível enviar o link. Tente novamente."); }
      finally { setBusy(false); }
      return;
    }
    const { error } = mode === "entrar"
      ? await supabase.auth.signInWithPassword({ email, password: senha })
      : await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) return toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : error.message);
    if (mode === "cadastrar") return toast.success("Conta criada! Confira seu e-mail para confirmar.");
    navigate({ to: "/conta" });
    return undefined;
  }

  async function google() {
    sessionStorage.setItem("kinho-google-login-pending", "1");
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/conta" });
    if (r && "error" in r && r.error) { sessionStorage.removeItem("kinho-google-login-pending"); toast.error("Não foi possível entrar com Google"); }
  }

  return (
    <main>
      <PageHeader title={mode === "recuperar" ? "Esqueci a senha" : mode === "entrar" ? "Entrar" : "Criar conta"} subtitle="Mecânicos, equipe e clientes" />
      <form onSubmit={submit} className="space-y-3 px-4">
        <Input aria-label="E-mail" type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {mode !== "recuperar" && <Input aria-label="Senha" type="password" required minLength={6} placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={mode === "entrar" ? "current-password" : "new-password"} />}
        <Button type="submit" className="w-full" disabled={busy}>{mode === "recuperar" ? "Enviar link de recuperação" : mode === "entrar" ? "Entrar" : "Criar conta"}</Button>
        {mode !== "recuperar" && <Button type="button" variant="outline" className="w-full" onClick={google}>Continuar com Google</Button>}
        {mode === "entrar" && <button type="button" className="w-full text-sm text-primary underline" onClick={() => setMode("recuperar")}>Esqueci a senha</button>}
        <button type="button" className="w-full text-sm text-muted-foreground underline" onClick={() => setMode(mode === "entrar" ? "cadastrar" : "entrar")}>
          {mode === "recuperar" ? "Voltar para Entrar" : mode === "entrar" ? "Não tem conta? Criar agora" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}
