import type { ReactNode } from "react";
import type { Database } from "@/integrations/supabase/types";
import { cn } from "@/lib/utils";

export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type Mechanic = Database["public"]["Tables"]["mechanics"]["Row"];
export type Visit = Database["public"]["Tables"]["technical_visits"]["Row"];
export type DataRequest = Database["public"]["Tables"]["data_requests"]["Row"];

export const selectCls =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-2 rounded-2xl border border-border bg-surface p-4 text-sm", className)}>{children}</div>;
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "primary" | "danger" | "ok" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold",
        tone === "muted" && "bg-muted text-muted-foreground",
        tone === "primary" && "bg-primary text-primary-foreground",
        tone === "danger" && "bg-destructive text-destructive-foreground",
        tone === "ok" && "border border-primary text-primary",
      )}
    >
      {children}
    </span>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
