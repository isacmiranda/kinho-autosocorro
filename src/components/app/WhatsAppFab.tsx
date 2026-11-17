import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/format";

export function WhatsAppFab({ phone, message }: { phone: string; message?: string }) {
  if (!phone) return null;
  return (
    <a
      href={whatsappLink(phone, message ?? "Olá! Preciso de socorro com meu veículo.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      className="tap fixed bottom-28 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-success-foreground shadow-card"
    >
      <MessageCircle className="h-7 w-7" aria-hidden />
    </a>
  );
}
