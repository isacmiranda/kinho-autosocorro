import { z } from "zod";
export const mechanicAccessSchema = z.object({
  mechanicId: z.string().uuid(), password: z.string().min(8).max(128), role: z.enum(["mecanico", "admin"]).default("mecanico"),
});
export const registerMechanicSchema = z.object({
  nome: z.string().trim().min(2).max(120), telefone: z.string().min(10).max(30), email: z.string().trim().email().transform((v) => v.toLowerCase()),
  regiao: z.string().max(200), equipamento: z.string().max(200), password: z.string().min(8).max(128), role: z.enum(["mecanico", "admin"]),
});
