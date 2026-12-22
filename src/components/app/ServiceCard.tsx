import { Link } from "@tanstack/react-router";
import { CategoryIcon } from "./CategoryIcon";
import { formatBRL, whatsappLink } from "@/lib/format";
import type { CatalogCategory, CatalogService } from "@/features/catalog/types";
import { Button } from "@/components/ui/button";

export function ServiceCard({ service, category, whatsapp }: { service: CatalogService; category: CatalogCategory; whatsapp: string }) {
  const sobOrcamento = service.preco_base === null;
  return (
    <article className="flex flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-card">
      <div className="relative flex h-28 items-center justify-center bg-surface-elevated bg-header-glow">
        {service.imagem_url ? (
          <img src={service.imagem_url} alt={service.nome} width={512} height={224} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <CategoryIcon name={category.icone} className="h-12 w-12 text-primary" />
        )}
        <span className="absolute left-3 top-3 rounded-full border border-border bg-background/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">
          {service.tipo === "produto" ? "Produto" : "Serviço"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base leading-tight">{service.nome}</h3>
        {service.descricao && <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{service.descricao}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className={sobOrcamento ? "text-sm font-bold text-muted-foreground" : "text-xl font-extrabold text-primary"}>
            {formatBRL(service.preco_base)}
          </p>
          {sobOrcamento ? (
            <Button asChild size="sm" className="h-11">
              <a
                href={whatsappLink(whatsapp, `Olá! Gostaria de um orçamento para: ${service.nome}.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pedir orçamento
              </a>
            </Button>
          ) : (
            <Button asChild size="sm" className="h-11">
              <Link to="/solicitar" search={{ item: service.id }}>
                Solicitar
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
