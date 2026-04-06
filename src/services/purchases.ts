import apiClient from "@/lib/api-client";
import type { Purchase, PurchaseCreateRequest } from "@/types";
import type { PaginatedResponse } from "./products";

export interface PurchaseFilters {
  date_from?: string;
  date_to?: string;
  supplier_name?: string;
  product_id?: string;
  recorded_by?: string;
  page?: number;
  page_size?: number;
}

export const purchaseService = {
  async list(filters?: PurchaseFilters): Promise<PaginatedResponse<Purchase>> {
    const { data } = await apiClient.get("/purchases", { params: filters });
    return data;
  },

  async getById(id: string): Promise<Purchase> {
    const { data } = await apiClient.get<Purchase>(`/purchases/${id}`);
    return data;
  },

  async create(purchase: PurchaseCreateRequest): Promise<Purchase> {
    const { data } = await apiClient.post<Purchase>("/purchases", purchase);
    return data;
  },

  async getSuppliers(): Promise<Array<{ supplier_name: string; supplier_contact: string | null; purchase_count: number; last_purchase: string | null }>> {
    const { data } = await apiClient.get("/purchases/suppliers");
    return data;
  },
};
