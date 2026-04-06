"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { productService } from "@/services/products";
import { saleService } from "@/services/sales";
import type { Product, SaleCreateRequest } from "@/types";

interface LineItem {
  id: number;
  product_id: string;
  quantity: string;
  unit_price: string;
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

export default function AddSalePage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [customers, setCustomers] = useState<string[]>([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const customerRef = useRef<HTMLDivElement>(null);

  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");

  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: nextId++, product_id: "", quantity: "1", unit_price: "0" },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    productService
      .list({ page_size: 100 })
      .then((res) => setProducts(res.items))
      .catch(() => {})
      .finally(() => setLoadingProducts(false));
    saleService.getCustomers().then(setCustomers).catch(() => {});
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (customerRef.current && !customerRef.current.contains(e.target as Node)) {
        setShowCustomerSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCustomers = customers.filter((c) =>
    c.toLowerCase().includes(customerName.toLowerCase())
  );

  function addLine() {
    setLineItems((prev) => [
      ...prev,
      { id: nextId++, product_id: "", quantity: "1", unit_price: "0" },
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
          return {
            ...l,
            product_id: value,
            unit_price: product ? String(product.selling_price) : l.unit_price,
          };
        }
        return { ...l, [field]: value };
      })
    );
    setErrors((prev) => ({ ...prev, items: "" }));
  }

  const totalAmount = lineItems.reduce((sum, l) => {
    const qty = Number(l.quantity) || 0;
    const price = Number(l.unit_price) || 0;
    return sum + qty * price;
  }, 0);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (lineItems.length === 0) {
      errs.items = "At least one line item is required";
    }
    lineItems.forEach((l, i) => {
      if (!l.product_id) errs[`item_product_${i}`] = "Select a product";
      if (!l.quantity || Number(l.quantity) <= 0) errs[`item_qty_${i}`] = "Qty > 0";
      if (l.unit_price === "" || isNaN(Number(l.unit_price))) errs[`item_price_${i}`] = "Valid price";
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
      const payload: SaleCreateRequest = {
        items: lineItems.map((l) => ({
          product_id: l.product_id,
          quantity: Number(l.quantity),
          unit_price: Number(l.unit_price),
        })),
      };
      if (saleDate) payload.sale_date = saleDate;
      if (customerName.trim()) payload.customer_name = customerName.trim();
      if (notes.trim()) payload.notes = notes.trim();
      await saleService.create(payload);
      router.push("/sales");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to record sale. Please try again.";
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
          Sales <span className="text-ft-primary">&gt;</span> Record Sale
        </p>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-on-surface dark:text-slate-100 tracking-tight">
            Record New Sale
          </h1>
          <Link
            href="/sales"
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back to Sales
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-6">
          {/* Sale Details */}
          <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-sm shadow-xl p-6">
            <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              Sale Details
            </h2>
            {apiError && (
              <div className="bg-error-container text-on-error-container text-sm font-medium px-4 py-3 rounded-sm mb-4">
                {apiError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Sale Date</label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Reference No</label>
                <div className="py-2.5 px-4 bg-surface-container-low dark:bg-slate-700 rounded-sm text-sm text-on-surface-variant italic">
                  Auto-generated on save (SAL-XXXXXX)
                </div>
              </div>
              <div className="relative" ref={customerRef}>
                <label className={labelCls}>Customer Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => { setCustomerName(e.target.value); setShowCustomerSuggestions(true); }}
                  onFocus={() => setShowCustomerSuggestions(true)}
                  className={inputCls}
                  placeholder="Optional (Walk-in) or select from history"
                  autoComplete="off"
                />
                {showCustomerSuggestions && filteredCustomers.length > 0 && (
                  <div className="absolute top-full mt-1 z-10 w-full bg-surface-container-lowest dark:bg-slate-700 border border-ft-outline/30 dark:border-slate-600 rounded-lg shadow-lg overflow-hidden">
                    {filteredCustomers.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onMouseDown={() => { setCustomerName(c); setShowCustomerSuggestions(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-on-surface dark:text-slate-100 hover:bg-surface-container-low dark:hover:bg-slate-600 transition flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant">history</span>
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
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

            {errors.items && (
              <p className="text-xs text-ft-error mb-3">{errors.items}</p>
            )}

            {/* Table Header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Product</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Quantity</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Unit Price</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Line Total</span>
              <span />
            </div>

            <div className="space-y-2">
              {lineItems.map((line, i) => {
                const lineTotal = (Number(line.quantity) || 0) * (Number(line.unit_price) || 0);
                return (
                  <div key={line.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 items-start">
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
                      {errors[`item_product_${i}`] && (
                        <p className="text-xs text-ft-error mt-0.5">{errors[`item_product_${i}`]}</p>
                      )}
                    </div>
                    <div>
                      <input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) => updateLine(line.id, "quantity", e.target.value)}
                        className={inputCls}
                      />
                      {errors[`item_qty_${i}`] && (
                        <p className="text-xs text-ft-error mt-0.5">{errors[`item_qty_${i}`]}</p>
                      )}
                    </div>
                    <div>
                      <input
                        type="number"
                        min="0"
                        value={line.unit_price}
                        onChange={(e) => updateLine(line.id, "unit_price", e.target.value)}
                        className={inputCls}
                      />
                      {errors[`item_price_${i}`] && (
                        <p className="text-xs text-ft-error mt-0.5">{errors[`item_price_${i}`]}</p>
                      )}
                    </div>
                    <div className="py-2.5 px-4 bg-surface-container-low dark:bg-slate-700 rounded-sm text-sm font-bold text-on-surface dark:text-slate-100">
                      {formatCurrency(lineTotal)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      disabled={lineItems.length === 1}
                      className="p-2.5 text-on-surface-variant hover:text-ft-error transition-colors disabled:opacity-30"
                      title="Remove row"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Total */}
            <div className="mt-4 pt-4 border-t border-surface-container-high dark:border-slate-700 flex items-center justify-end gap-4">
              <span className="text-sm font-bold text-on-surface-variant uppercase tracking-widest">Total Amount</span>
              <span className="text-2xl font-black text-on-surface dark:text-slate-100">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <Link
              href="/sales"
              className="px-5 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 text-on-primary dark:text-white font-bold text-sm rounded-sm shadow-lg shadow-ft-primary/10 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined text-base animate-spin">refresh</span>
                  Recording...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">receipt</span>
                  Record Sale
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
