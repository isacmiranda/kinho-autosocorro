import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "cliente" | "mecanico" | "admin";

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const load = async (u: User | null) => {
      setUser(u);
      if (u) {
        // Links a mechanic profile the admin pre-registered with this (confirmed) email.
        await supabase.rpc("claim_my_mechanic").then(() => undefined, () => undefined);
        const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
        if (alive) setRoles((data ?? []).map((r) => r.role as Role));
      } else setRoles([]);
      if (alive) setLoading(false);
    };
    supabase.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { load(s?.user ?? null); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  return { user, roles, loading, isAdmin: roles.includes("admin"), isMechanic: roles.includes("mecanico") };
}
