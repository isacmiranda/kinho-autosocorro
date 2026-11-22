import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, jsonSchema, NoObjectGeneratedError, Output, streamText } from "ai";
import { createLovableAiGatewayRunIdFetch } from "./run-id.server";
import type { AiResumo } from "./types";
export type { AiResumo };


const schema = jsonSchema<AiResumo>({
  type: "object",
  additionalProperties: false,
  required: ["resumo", "causa_provavel", "ferramentas", "urgencia", "alertas"],
  properties: {
    resumo: { type: "string" },
    causa_provavel: { type: "string" },
    ferramentas: { type: "array", items: { type: "string" } },
    urgencia: { type: "string", enum: ["baixa", "media", "alta"] },
    alertas: { type: ["string", "null"] },
  },
});

const SYSTEM = `Você é um mecânico-chefe de auto socorro em São Paulo. Leia o relato do cliente e prepare o mecânico que vai até o local.
Responda em português do Brasil, curto e direto:
- resumo: até 2 frases do que está acontecendo.
- causa_provavel: a causa mais provável (e uma alternativa, se fizer sentido).
- ferramentas: até 6 itens de ferramentas/peças para levar (ex.: bateria 60Ah, cabo de chupeta, scanner OBD2).
- urgencia: alta se houver risco à segurança (fumaça, cheiro de combustível, freio, local perigoso), media se o carro não roda, baixa caso contrário.
- alertas: cuidados de segurança importantes, ou null.
Não invente dados que não estão no relato.`;

export class AiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function summarizeProblem(input: { problema: string; veiculo: string; servicos: string }): Promise<AiResumo> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new AiError("IA não configurada", 401);
  const runIdFetch = createLovableAiGatewayRunIdFetch();
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system: SYSTEM,
      messages: [{ role: "user", content: `Veículo: ${input.veiculo || "não informado"}\nServiços pedidos: ${input.servicos || "não informado"}\nRelato do cliente: ${input.problema}` }],
      output: Output.object({ schema }),
      maxRetries: 0,
      providerOptions: {
        openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] },
      },
    });
    const out = await result.output;
    return { ...out, ferramentas: (out.ferramentas ?? []).slice(0, 6) };
  } catch (e) {
    if (NoObjectGeneratedError.isInstance(e)) throw new AiError("A IA não conseguiu montar o resumo", 502);
    if (APICallError.isInstance(e)) {
      const s = e.statusCode ?? 500;
      console.error("ai summary", s, e.message);
      if (s === 402) throw new AiError("Créditos de IA esgotados. Adicione créditos para voltar a gerar resumos.", 402);
      if (s === 429) throw new AiError("Muitos pedidos à IA agora. Tente de novo em instantes.", 429);
      if (s === 403) throw new AiError("Uso de IA bloqueado no momento.", 403);
      throw new AiError("A IA está indisponível agora", s);
    }
    console.error("ai summary", e);
    throw new AiError("A IA está indisponível agora", 500);
  }
}
