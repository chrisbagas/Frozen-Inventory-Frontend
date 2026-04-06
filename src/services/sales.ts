import apiClient from "@/lib/api-client";
import type { Sale, SaleCreateRequest } from "@/types";
import type { PaginatedResponse } from "./products";

export interface SaleFilters {
  date_from?: string;
  date_to?: string;
  recorded_by?: string;
  product_id?: string;
  customer_name?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export const saleService = {
  async list(filters?: SaleFilters): Promise<PaginatedResponse<Sale>> {
    const { data } = await apiClient.get("/sales", { params: filters });
    return data;
  },

  async getById(id: string): Promise<Sale> {
    const { data } = await apiClient.get<Sale>(`/sales/${id}`);
    return data;
  },

  async create(sale: SaleCreateRequest): Promise<Sale> {
    const { data } = await apiClient.post<Sale>("/sales", sale);
    return data;
  },

  async void(id: string): Promise<void> {
    await apiClient.post(`/sales/${id}/void`);
  },

  async updateStatus(id: string, status: "pending" | "completed" | "voided"): Promise<Sale> {
    const { data } = await apiClient.patch<Sale>(`/sales/${id}/status`, { status });
    return data;
  },

  async getCustomers(): Promise<string[]> {
    const { data } = await apiClient.get<string[]>("/sales/customers");
    return data;
  },
};
