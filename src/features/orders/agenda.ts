import type { Database } from "@/integrations/supabase/types";
import type { OrderStatus } from "./types";
type Order = Database["public"]["Tables"]["orders"]["Row"];
export function scheduledOrders(orders: Order[]) {
  return orders.filter((o) => o.agendado_para && !["concluido", "cancelado"].includes(o.status))
    .sort((a, b) => (a.agendado_para ?? "").localeCompare(b.agendado_para ?? "") || a.id.localeCompare(b.id));
}
export function nextOrderStep(status: OrderStatus, modalidade: string): [OrderStatus, string] | undefined {
  if (status === "aceito") return modalidade === "retirada" ? ["em_atendimento", "Iniciar atendimento na oficina"] : ["a_caminho", "Estou a caminho"];
  if (status === "a_caminho") return ["no_local", "Cheguei no local"];
  if (status === "no_local") return ["em_atendimento", "Iniciar atendimento"];
  if (status === "em_atendimento") return ["concluido", "Finalizar atendimento"];
  return undefined;
}
export function canSeeRevenue(isAdmin: boolean) { return isAdmin === true; }
