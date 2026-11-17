import { Link, useLocation } from "@tanstack/react-router";
import { Home, LayoutGrid, ReceiptText, UserRound, Siren } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Início", icon: Home },
  { to: "/catalogo", label: "Catálogo", icon: LayoutGrid },
  { to: "/solicitar", label: "SOS", icon: Siren, center: true },
  { to: "/pedidos", label: "Pedidos", icon: ReceiptText },
  { to: "/conta", label: "Conta", icon: UserRound },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur pb-safe"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5 items-end px-2 pt-2">
        {items.map((it) => {
          const active = it.to === "/" ? pathname === "/" : pathname.startsWith(it.to);
          const Icon = it.icon;
          if ("center" in it && it.center) {
            return (
              <li key={it.to} className="flex justify-center">
                <Link
                  to={it.to}
                  aria-label="Pedir socorro agora"
                  className="tap -mt-7 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow pulse-ring"
                >
                  <Icon className="h-6 w-6" aria-hidden />
                  <span className="text-[11px] font-extrabold leading-none">SOS</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={it.to}>
              <Link
                to={it.to}
                className={cn(
                  "tap flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
