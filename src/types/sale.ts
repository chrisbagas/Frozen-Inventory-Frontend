export interface SaleLineItem {
  line_id: string;
  sale_id: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Sale {
  sale_id: string;
  sale_date: string;
  reference_no: string | null;
  customer_name: string | null;
  notes: string | null;
  total_amount: number;
  recorded_by: string;
  created_at: string;
  is_voided: boolean;
  status: "pending" | "completed" | "voided";
  items: SaleLineItem[];
}

export interface SaleCreateLineItem {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface SaleCreateRequest {
  sale_date?: string;
  reference_no?: string;
  customer_name?: string;
  notes?: string;
  items: SaleCreateLineItem[];
}
