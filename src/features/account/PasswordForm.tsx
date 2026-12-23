import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { passwordProblem } from "./password";

export function PasswordForm({ recovery = false, onDone }: { recovery?: boolean; onDone?: () => void }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password, confirmation);
    if (problem) { toast.error(problem); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser(recovery ? { password } : { password, current_password: current });
      if (error) { toast.error(recovery ? "Não foi possível salvar. Solicite um novo link se ele expirou." : "Não foi possível alterar. Confira a senha atual."); return; }
      setCurrent(""); setPassword(""); setConfirmation("");
      toast.success("Senha atualizada"); onDone?.();
    } catch { toast.error("Não foi possível atualizar a senha. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-3">
    {!recovery && <div><Label htmlFor="current-password">Senha atual</Label><Input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} /></div>}
    <div><Label htmlFor="new-password">Nova senha</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
    <div><Label htmlFor="confirm-password">Confirmar nova senha</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></div>
    <Button type="submit" disabled={busy} className="w-full">{busy ? "Salvando…" : "Salvar nova senha"}</Button>
  </form>;
}
