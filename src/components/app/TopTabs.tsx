import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function TopTabs() {
  const { pathname, search } = useLocation();
  const cat = (search as { categoria?: string }).categoria;
  const tabs = [
    { label: "Socorro", to: "/" as const, active: pathname === "/" },
    { label: "Catálogo", to: "/catalogo" as const, active: pathname === "/catalogo" && cat !== "oficina" },
    { label: "Oficina", to: "/catalogo" as const, search: { categoria: "oficina" }, active: pathname === "/catalogo" && cat === "oficina" },
    { label: "Meus pedidos", to: "/pedidos" as const, active: pathname.startsWith("/pedidos") },
  ];
  return (
    <nav aria-label="Seções" className="no-scrollbar -mx-4 overflow-x-auto px-4">
      <ul className="flex gap-6 border-b border-border">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              to={t.to}
              search={t.search ?? {}}
              className={cn(
                "relative block whitespace-nowrap pb-3 pt-1 text-sm font-bold transition-colors",
                t.active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={t.active ? "page" : undefined}
            >
              {t.label}
              {t.active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
