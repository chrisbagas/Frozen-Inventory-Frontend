"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { productService } from "@/services/products";
import { purchaseService } from "@/services/purchases";
import type { Product, PurchaseCreateRequest } from "@/types";

interface LineItem {
  id: number;
  product_id: string;
  quantity: string;
  unit_cost: string;
  expiry_date: string;
}

interface Supplier {
  supplier_name: string;
  supplier_contact: string | null;
  purchase_count: number;
  last_purchase: string | null;
}

const inputCls =
  "w-full bg-surface-container-low dark:bg-slate-700 text-on-surface dark:text-slate-100 text-sm font-medium px-4 py-2.5 rounded-sm border-none focus:ring-2 focus:ring-ft-primary/20 transition-all";

const labelCls =
  "block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1.5";

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

let nextId = 1;

export default function AddPurchasePage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [supplierSuggestions, setSupplierSuggestions] = useState<Supplier[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const supplierRef = useRef<HTMLDivElement>(null);

  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [supplierName, setSupplierName] = useState("");
  const [supplierContact, setSupplierContact] = useState("");
  const [notes, setNotes] = useState("");

  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: nextId++, product_id: "", quantity: "1", unit_cost: "0", expiry_date: "" },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    productService.list({ page_size: 100 }).then((res) => setProducts(res.items)).catch(() => {}).finally(() => setLoadingProducts(false));
    purchaseService.getSuppliers().then(setSuppliers).catch(() => {});
  }, []);

  // Click outside to close suggestions
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (supplierRef.current && !supplierRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function onSupplierInput(val: string) {
    setSupplierName(val);
    setErrors((prev) => ({ ...prev, supplier_name: "" }));
    if (val.trim().length > 0) {
      const filtered = suppliers.filter((s) =>
        s.supplier_name.toLowerCase().includes(val.toLowerCase())
      );
      setSupplierSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }

  function selectSupplier(s: Supplier) {
    setSupplierName(s.supplier_name);
    setSupplierContact(s.supplier_contact ?? "");
    setShowSuggestions(false);
  }

  function addLine() {
    setLineItems((prev) => [
      ...prev,
      { id: nextId++, product_id: "", quantity: "1", unit_cost: "0", expiry_date: "" },
    ]);
  }

  function removeLine(id: number) {
    setLineItems((prev) => prev.filter((l) => l.id !== id));
  }

  function updateLine(id: number, field: keyof Omit<LineItem, "id">, value: string) {
    setLineItems((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        if (field === "product_id") {
          const product = products.find((p) => p.product_id === value);
          return { ...l, product_id: value, unit_cost: product ? String(product.cost_price) : l.unit_cost };
        }
        return { ...l, [field]: value };
      })
    );
    setErrors((prev) => ({ ...prev, items: "" }));
  }

  const totalCost = lineItems.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_cost) || 0), 0);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!supplierName.trim()) errs.supplier_name = "Supplier name is required";
    if (lineItems.length === 0) errs.items = "At least one line item is required";
    lineItems.forEach((l, i) => {
      if (!l.product_id) errs[`item_product_${i}`] = "Select a product";
      if (!l.quantity || Number(l.quantity) <= 0) errs[`item_qty_${i}`] = "Qty > 0";
      if (l.unit_cost === "" || isNaN(Number(l.unit_cost))) errs[`item_cost_${i}`] = "Valid cost";
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError("");
    try {
      const payload: PurchaseCreateRequest = {
        supplier_name: supplierName.trim(),
        items: lineItems.map((l) => {
          const item: PurchaseCreateRequest["items"][0] = {
            product_id: l.product_id,
            quantity: Number(l.quantity),
            unit_cost: Number(l.unit_cost),
          };
          if (l.expiry_date) item.expiry_date = l.expiry_date;
          return item;
        }),
      };
      if (purchaseDate) payload.purchase_date = purchaseDate;
      if (supplierContact.trim()) payload.supplier_contact = supplierContact.trim();
      if (notes.trim()) payload.notes = notes.trim();
      await purchaseService.create(payload);
      router.push("/purchases");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to record purchase. Please try again.";
      setApiError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 p-6 space-y-6 dark:bg-slate-900">
      {/* Header */}
      <div>
        <p className="text-[10px] uppercase tracking-[0.15em] font-bold text-on-surface-variant mb-1">
          Purchases <span className="text-ft-primary">&gt;</span> Record Purchase
        </p>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-on-surface dark:text-slate-100 tracking-tight">
            Record New Purchase
          </h1>
          <Link
            href="/purchases"
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back to Purchases
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-6">
          {/* Purchase Details */}
          <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-sm shadow-xl p-6">
            <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              Purchase Details
            </h2>
            {apiError && (
              <div className="bg-error-container text-on-error-container text-sm font-medium px-4 py-3 rounded-sm mb-4">
                {apiError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Purchase Date</label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Reference No</label>
                <div className="py-2.5 px-4 bg-surface-container-low dark:bg-slate-700 rounded-sm text-sm text-on-surface-variant italic">
                  Auto-generated on save (PUR-XXXXXX)
                </div>
              </div>

              {/* Supplier Name with autocomplete */}
              <div className="relative" ref={supplierRef}>
                <label className={labelCls}>Supplier Name *</label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => onSupplierInput(e.target.value)}
                  onFocus={() => {
                    if (supplierName.trim() && supplierSuggestions.length > 0) setShowSuggestions(true);
                    else if (!supplierName.trim() && suppliers.length > 0) {
                      setSupplierSuggestions(suppliers.slice(0, 8));
                      setShowSuggestions(true);
                    }
                  }}
                  className={inputCls}
                  placeholder="Type or select from history..."
                  autoComplete="off"
                />
                {errors.supplier_name && (
                  <p className="mt-1 text-xs text-ft-error">{errors.supplier_name}</p>
                )}
                {showSuggestions && (
                  <div className="absolute z-20 top-full mt-1 w-full bg-surface-container-lowest dark:bg-slate-700 rounded-sm shadow-xl border border-surface-container-high dark:border-slate-600 max-h-48 overflow-y-auto">
                    {supplierSuggestions.map((s) => (
                      <button
                        key={s.supplier_name}
                        type="button"
                        onClick={() => selectSupplier(s)}
                        className="w-full text-left px-4 py-2.5 hover:bg-surface-container-low dark:hover:bg-slate-600 transition-colors"
                      >
                        <p className="text-sm font-medium text-on-surface dark:text-slate-100">{s.supplier_name}</p>
                        <p className="text-[10px] text-on-surface-variant">
                          {s.purchase_count} purchase{s.purchase_count !== 1 ? "s" : ""}
                          {s.supplier_contact ? ` · ${s.supplier_contact}` : ""}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className={labelCls}>Supplier Contact</label>
                <input
                  type="text"
                  value={supplierContact}
                  onChange={(e) => setSupplierContact(e.target.value)}
                  className={inputCls}
                  placeholder="Phone / email (optional)"
                />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={inputCls}
                  rows={2}
                  placeholder="Optional notes..."
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-sm shadow-xl p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant">
                Line Items
              </h2>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low dark:bg-slate-700 text-on-surface dark:text-slate-100 text-xs font-bold rounded-sm hover:bg-surface-container-high transition-all"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                Add Row
              </button>
            </div>

            {errors.items && <p className="text-xs text-ft-error mb-3">{errors.items}</p>}

            <div className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-3 mb-2">
              {["Product", "Quantity", "Unit Cost", "Expiry Date", "Line Total", ""].map((h) => (
                <span key={h} className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{h}</span>
              ))}
            </div>

            <div className="space-y-2">
              {lineItems.map((line, i) => {
                const lineTotal = (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0);
                return (
                  <div key={line.id} className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-3 items-start">
                    <div>
                      <select
                        value={line.product_id}
                        onChange={(e) => updateLine(line.id, "product_id", e.target.value)}
                        className={inputCls + " appearance-none cursor-pointer"}
                        disabled={loadingProducts}
                      >
                        <option value="">Select product...</option>
                        {products.map((p) => (
                          <option key={p.product_id} value={p.product_id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </select>
                      {errors[`item_product_${i}`] && <p className="text-xs text-ft-error mt-0.5">{errors[`item_product_${i}`]}</p>}
                    </div>
                    <div>
                      <input type="number" min="1" value={line.quantity} onChange={(e) => updateLine(line.id, "quantity", e.target.value)} className={inputCls} />
                      {errors[`item_qty_${i}`] && <p className="text-xs text-ft-error mt-0.5">{errors[`item_qty_${i}`]}</p>}
                    </div>
                    <div>
                      <input type="number" min="0" value={line.unit_cost} onChange={(e) => updateLine(line.id, "unit_cost", e.target.value)} className={inputCls} />
                      {errors[`item_cost_${i}`] && <p className="text-xs text-ft-error mt-0.5">{errors[`item_cost_${i}`]}</p>}
                    </div>
                    <input type="date" value={line.expiry_date} onChange={(e) => updateLine(line.id, "expiry_date", e.target.value)} className={inputCls} />
                    <div className="py-2.5 px-4 bg-surface-container-low dark:bg-slate-700 rounded-sm text-sm font-bold text-on-surface dark:text-slate-100">
                      {formatCurrency(lineTotal)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      disabled={lineItems.length === 1}
                      className="p-2.5 text-on-surface-variant hover:text-ft-error transition-colors disabled:opacity-30"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-surface-container-high dark:border-slate-700 flex items-center justify-end gap-4">
              <span className="text-sm font-bold text-on-surface-variant uppercase tracking-widest">Total Cost</span>
              <span className="text-2xl font-black text-on-surface dark:text-slate-100">{formatCurrency(totalCost)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <Link href="/purchases" className="px-5 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 text-on-primary dark:text-white font-bold text-sm rounded-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {submitting ? (
                <><span className="material-symbols-outlined text-base animate-spin">refresh</span>Recording...</>
              ) : (
                <><span className="material-symbols-outlined text-base">local_shipping</span>Record Purchase</>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
