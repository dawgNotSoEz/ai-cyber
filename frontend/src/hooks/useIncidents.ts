import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";
import type { Incident } from "../types";

export type IncidentFilters = {
  search?: string;
  severity?: string;
  status?: string;
  category?: string;
};

export function useIncidents(filters: IncidentFilters) {
  return useQuery({
    queryKey: ["incidents", filters],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      return (await api.get("/incidents", { params })).data.data as Incident[];
    },
    retry: false
  });
}
