import { queryOptions } from "@tanstack/react-query";
import { getAvailableCount, getCatalog, getPublicSettings } from "./catalog.functions";

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => getCatalog(),
  staleTime: 60_000,
});

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: () => getPublicSettings(),
  staleTime: 5 * 60_000,
});

export const availableQuery = queryOptions({
  queryKey: ["available-mechanics"],
  queryFn: () => getAvailableCount(),
  refetchInterval: 15_000,
});
