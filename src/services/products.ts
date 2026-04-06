import apiClient from "@/lib/api-client";
import type { Product, ProductCreateRequest, ProductUpdateRequest } from "@/types";

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface ProductFilters {
  category?: string;
  sub_category?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export const productService = {
  async list(filters?: ProductFilters): Promise<PaginatedResponse<Product>> {
    const { data } = await apiClient.get("/products", { params: filters });
    return data;
  },

  async getById(id: string): Promise<Product> {
    const { data } = await apiClient.get<Product>(`/products/${id}`);
    return data;
  },

  async create(product: ProductCreateRequest): Promise<Product> {
    const { data } = await apiClient.post<Product>("/products", product);
    return data;
  },

  async update(id: string, product: ProductUpdateRequest): Promise<Product> {
    const { data } = await apiClient.put<Product>(`/products/${id}`, product);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },

  async uploadImage(productId: string, file: File): Promise<{ image_url: string; image_id: string }> {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post(`/products/${productId}/image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async toggleImage(productId: string, enabled: boolean): Promise<void> {
    await apiClient.patch(`/products/${productId}/image/toggle`, { enabled });
  },

  async getDefaultImages(): Promise<{ url: string; name: string; category: string }[]> {
    const { data } = await apiClient.get("/products/default-images");
    return data;
  },
};
