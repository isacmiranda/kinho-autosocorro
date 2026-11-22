export interface AiResumo {
  resumo: string;
  causa_provavel: string;
  ferramentas: string[];
  urgencia: "baixa" | "media" | "alta";
  alertas: string | null;
}
