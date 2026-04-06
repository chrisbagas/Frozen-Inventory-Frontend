import apiClient from "@/lib/api-client";
import type { StockMovement, DashboardSummary } from "@/types";
import type { PaginatedResponse } from "./products";

export interface StockMovementFilters {
  product_id?: string;
  product_name?: string;
  source_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export const stockService = {
  async getMovements(filters?: StockMovementFilters): Promise<PaginatedResponse<StockMovement>> {
    const { data } = await apiClient.get("/stock/movements", { params: filters });
    return data;
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const { data } = await apiClient.get<DashboardSummary>("/dashboard/summary");
    return data;
  },
};
