import { AlertTriangle, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-border bg-surface px-6 py-10 text-center">
      <Inbox className="h-10 w-10 text-muted-foreground" aria-hidden />
      <h3 className="mt-3 text-lg">{title}</h3>
      {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-[20px] border border-destructive/40 bg-surface px-6 py-10 text-center">
      <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden />
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
      {onRetry && (
        <Button variant="surface" className="mt-5" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}
