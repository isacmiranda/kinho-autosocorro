import { z } from "zod";
export const strokeSchema = z.array(z.array(z.object({ x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) })).min(2).max(2000)).max(100);
export type Strokes = z.infer<typeof strokeSchema>;
export const signatureSchema = z.object({ orderId: z.string().uuid(), customer: strokeSchema, mechanic: strokeSchema });
