export type StockMovementSource = "sale" | "purchase" | "manual_adjustment";

export interface StockMovement {
  id: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  source_type: StockMovementSource;
  source_id: string | null;
  source_reference?: string;  // sale/purchase reference_no
  party_name?: string;        // customer_name (sale) | supplier_name (purchase)
  quantity_change: number;
  resulting_balance: number;
  reason: string | null;
  recorded_by: string;
  created_at: string;
}

export interface DashboardSummary {
  total_products: number;
  low_stock_count: number;
  todays_sales_total: number;
  todays_purchases_total: number;
  expiring_soon: Product[];
  low_stock_items: Product[];
  recent_activity: StockMovement[];
}

import type { Product } from "./product";
