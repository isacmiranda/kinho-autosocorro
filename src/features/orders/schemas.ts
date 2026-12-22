import { z } from "zod";
import { isValidPhoneBR } from "@/lib/format";

export const createOrderSchema = z
  .object({
    urgencia: z.enum(["imediato", "agendado"]),
    modalidade: z.enum(["entrega", "retirada"]).default("entrega"),
    agendado_para: z.string().datetime().optional().nullable(),
    itens: z
      .array(
        z.object({
          service_id: z.string().uuid(),
          quantidade: z.number().int().min(1).max(10),
          instalacao: z.boolean().optional(),
        }),
      )
      .min(1, "Escolha pelo menos um item")
      .max(15),
    veiculo: z.object({
      marca: z.string().trim().min(1, "Informe a marca").max(40),
      modelo: z.string().trim().min(1, "Informe o modelo").max(60),
      placa: z.string().trim().max(8).optional().default(""),
    }),
    descricao_problema: z.string().trim().max(800).optional().default(""),
    endereco: z.string().trim().min(5, "Informe o endereço").max(240),
    cep: z.string().trim().max(9).optional().default(""),
    referencia: z.string().trim().max(160).optional().default(""),
    lat: z.number().min(-90).max(90).optional().nullable(),
    lng: z.number().min(-180).max(180).optional().nullable(),
    fotos: z.array(z.string().regex(/^uploads\/[a-f0-9-]{36}\.jpg$/)).max(3).default([]),
    nome: z.string().trim().min(2, "Informe seu nome").max(80),
    telefone: z.string().refine(isValidPhoneBR, "WhatsApp inválido"),
    forma_pagamento: z.enum(["pix", "cartao_local", "dinheiro_local"]),
    troco_para: z.number().min(0).max(10000).optional().nullable(),
    consentimentos: z.object({
      politica: z.literal(true, { errorMap: () => ({ message: "É preciso aceitar a política" }) }),
      localizacao: z.boolean(),
      ofertas: z.boolean(),
    }),
  })
  .superRefine((v, ctx) => {
    if (v.urgencia === "agendado") {
      if (!v.agendado_para) {
        ctx.addIssue({ code: "custom", path: ["agendado_para"], message: "Escolha data e hora" });
      } else if (new Date(v.agendado_para).getTime() < Date.now() + 15 * 60_000) {
        ctx.addIssue({ code: "custom", path: ["agendado_para"], message: "Escolha um horário futuro" });
      }
    }
  });

export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const tokenSchema = z.object({ token: z.string().regex(/^[a-z0-9]{32,64}$/) });
