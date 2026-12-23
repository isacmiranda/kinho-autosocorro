import { z } from "zod";
export const mechanicAccessSchema = z.object({
  mechanicId: z.string().uuid(), password: z.string().min(8).max(128),
});
