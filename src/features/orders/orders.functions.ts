import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createOrderSchema, tokenSchema } from "./schemas";

async function requestIpHash() {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const { hashIp } = await import("@/lib/supabase-public.server");
  const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim();
  return hashIp(ip);
}

export const createOrderFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createOrderSchema.parse(input))
  .handler(async ({ data }) => {
    const { createOrder } = await import("./orders.server");
    return createOrder(data, await requestIpHash());
  });

export const getOrderFn = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => tokenSchema.parse(input))
  .handler(async ({ data }) => {
    const { getOrderByToken } = await import("./orders.server");
    return getOrderByToken(data.token);
  });

export const createPhotoUploadFn = createServerFn({ method: "POST" }).handler(async () => {
  const { createPhotoUploadUrl } = await import("./orders.server");
  return createPhotoUploadUrl();
});

export const createProofUploadFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => tokenSchema.parse(input))
  .handler(async ({ data }) => {
    const { createProofUploadUrl } = await import("./orders.server");
    return createProofUploadUrl(data.token);
  });

export const confirmProofFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    tokenSchema.extend({ path: z.string().max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { confirmProof } = await import("./orders.server");
    return confirmProof(data.token, data.path);
  });

export const submitReviewFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    tokenSchema
      .extend({ nota: z.number().int().min(1).max(5), comentario: z.string().trim().max(500).optional().nullable() })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { submitReview } = await import("./orders.server");
    return submitReview(data.token, data.nota, data.comentario || null);
  });

export const cancelOrderFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => tokenSchema.parse(input))
  .handler(async ({ data }) => {
    const { cancelOrder } = await import("./orders.server");
    return cancelOrder(data.token);
  });
