import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

export function PageHeader({ title, subtitle, back = true, children }: { title: string; subtitle?: string; back?: boolean; children?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="relative overflow-hidden bg-header-glow px-4 pb-4 pt-5">
      <div className="flex items-center gap-3">
        {back && (
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/" }))}
            aria-label="Voltar"
            className="tap flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl">{title}</h1>
          {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <Link to="/" aria-label="Início">
          <Logo className="h-10 w-10" />
        </Link>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </header>
  );
}
