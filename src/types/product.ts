export type ProductCategory = "frozen_food" | "fish_product";

export interface Product {
  product_id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  sub_category: string | null;
  unit: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  min_stock_level: number;
  expiry_date: string | null;
  is_active: boolean;
  image_url: string | null;
  image_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductCreateRequest {
  name: string;
  sku: string;
  category: ProductCategory;
  sub_category?: string;
  unit: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  min_stock_level: number;
  expiry_date?: string;
}

export interface ProductUpdateRequest extends Partial<ProductCreateRequest> {}
