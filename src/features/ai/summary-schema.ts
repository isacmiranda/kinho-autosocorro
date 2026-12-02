import { z } from "zod";

export const summarySchema = z.object({
  resumo: z.string(),
  causa_provavel: z.string(),
  ferramentas: z.array(z.string()).max(6),
  urgencia: z.enum(["baixa", "media", "alta"]),
  alertas: z.string().nullable(),
});

export const summaryJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["resumo", "causa_provavel", "ferramentas", "urgencia", "alertas"],
  properties: {
    resumo: { type: "string" }, causa_provavel: { type: "string" },
    ferramentas: { type: "array", maxItems: 6, items: { type: "string" } },
    urgencia: { type: "string", enum: ["baixa", "media", "alta"] },
    alertas: { type: ["string", "null"] },
  },
};