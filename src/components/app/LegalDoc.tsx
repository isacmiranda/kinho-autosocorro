import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { settingsQuery } from "@/features/catalog/queries";
import { whatsappLink } from "@/lib/format";

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function LegalDoc({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const c = s.controlador;
  return (
    <main>
      <PageHeader title={title} subtitle={`Atualizado em ${updated}`} />
      <div className="space-y-6 px-4 pb-10 text-sm leading-relaxed text-muted-foreground">
        {children}
        <LegalSection title="Quem é o responsável">
          <div className="rounded-[20px] border border-border bg-surface p-4">
            <p className="font-bold text-foreground">{c.razao_social || s.nome_negocio}</p>
            {c.cnpj && <p>CNPJ {c.cnpj}</p>}
            <p>{s.endereco}</p>
            {c.email_dpo && <p>E-mail: <a className="text-link underline" href={`mailto:${c.email_dpo}`}>{c.email_dpo}</a></p>}
            {s.whatsapp_plantao && (
              <p>WhatsApp: <a className="text-link underline" target="_blank" rel="noopener noreferrer" href={whatsappLink(s.whatsapp_plantao, "Olá! Tenho uma dúvida sobre meus dados.")}>falar com a Kinho</a></p>
            )}
          </div>
          <p>Para pedir cópia, correção ou exclusão dos seus dados, use a página <Link to="/meus-dados" className="text-link underline">Meus dados</Link>.</p>
        </LegalSection>
      </div>
    </main>
  );
}
