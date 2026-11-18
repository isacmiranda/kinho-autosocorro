import { queryOptions } from "@tanstack/react-query";
import { getOrderFn } from "./orders.functions";

export const orderQuery = (token: string) =>
  queryOptions({
    queryKey: ["order", token],
    queryFn: () => getOrderFn({ data: { token } }),
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === "concluido" || s === "cancelado" ? false : 8000;
    },
  });
