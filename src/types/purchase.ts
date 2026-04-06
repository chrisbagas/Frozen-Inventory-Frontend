export interface PurchaseLineItem {
  line_id: string;
  purchase_id: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  quantity: number;
  unit_cost: number;
  line_total: number;
  expiry_date: string | null;
}

export interface Purchase {
  purchase_id: string;
  purchase_date: string;
  reference_no: string | null;
  supplier_name: string;
  supplier_contact: string | null;
  total_cost: number;
  notes: string | null;
  recorded_by: string;
  created_at: string;
  items: PurchaseLineItem[];
}

export interface PurchaseCreateLineItem {
  product_id: string;
  quantity: number;
  unit_cost: number;
  expiry_date?: string;
}

export interface PurchaseCreateRequest {
  purchase_date?: string;
  reference_no?: string;
  supplier_name: string;
  supplier_contact?: string;
  notes?: string;
  items: PurchaseCreateLineItem[];
}
