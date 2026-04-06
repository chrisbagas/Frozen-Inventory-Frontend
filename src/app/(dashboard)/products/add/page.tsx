"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import apiClient from "@/lib/api-client";
import { productService } from "@/services/products";
import type { ProductCreateRequest, ProductCategory } from "@/types";

function formatFieldError(msg: string) {
  return <p className="mt-1 text-xs text-ft-error">{msg}</p>;
}

const inputCls =
  "w-full bg-surface-container-low dark:bg-slate-700 text-on-surface dark:text-slate-100 text-sm font-medium px-4 py-2.5 rounded-sm border-none focus:ring-2 focus:ring-ft-primary/20 transition-all";

const labelCls = "block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1.5";

export default function AddProductPage() {
  const router = useRouter();

  const [form, setForm] = useState<{
    name: string;
    sku: string;
    category: ProductCategory | "";
    sub_category: string;
    unit: string;
    cost_price: string;
    selling_price: string;
    stock_quantity: string;
    min_stock_level: string;
    expiry_date: string;
  }>({
    name: "",
    sku: "",
    category: "",
    sub_category: "",
    unit: "",
    cost_price: "",
    selling_price: "",
    stock_quantity: "0",
    min_stock_level: "0",
    expiry_date: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [generatingSku, setGeneratingSku] = useState(false);

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  async function generateSku(category: string) {
    if (!category) return;
    setGeneratingSku(true);
    try {
      const { data } = await apiClient.get<{ sku: string }>("/products/next-sku", { params: { category } });
      setForm((prev) => ({ ...prev, sku: data.sku }));
      setErrors((prev) => ({ ...prev, sku: "" }));
    } catch { /* keep existing */ }
    finally { setGeneratingSku(false); }
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.sku.trim()) errs.sku = "SKU is required";
    if (!form.category) errs.category = "Category is required";
    if (!form.unit.trim()) errs.unit = "Unit is required";
    if (!form.cost_price || isNaN(Number(form.cost_price))) errs.cost_price = "Valid cost price required";
    if (!form.selling_price || isNaN(Number(form.selling_price))) errs.selling_price = "Valid selling price required";
    if (form.stock_quantity === "" || isNaN(Number(form.stock_quantity))) errs.stock_quantity = "Valid stock quantity required";
    if (form.min_stock_level === "" || isNaN(Number(form.min_stock_level))) errs.min_stock_level = "Valid min stock level required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError("");
    try {
      const payload: ProductCreateRequest = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        category: form.category as ProductCategory,
        unit: form.unit.trim(),
        cost_price: Number(form.cost_price),
        selling_price: Number(form.selling_price),
        stock_quantity: Number(form.stock_quantity),
        min_stock_level: Number(form.min_stock_level),
      };
      if (form.sub_category.trim()) payload.sub_category = form.sub_category.trim();
      if (form.expiry_date) payload.expiry_date = form.expiry_date;
      await productService.create(payload);
      router.push("/products");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to create product. Please try again.";
      setApiError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 p-6 space-y-6 dark:bg-slate-900">
      {/* Page Header */}
      <div>
        <p className="text-[10px] uppercase tracking-[0.15em] font-bold text-on-surface-variant mb-1">
          Inventory <span className="text-ft-primary">&gt;</span> Product Catalog{" "}
          <span className="text-ft-primary">&gt;</span> Add Product
        </p>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-on-surface dark:text-slate-100 tracking-tight">
            Add New Product
          </h1>
          <Link
            href="/products"
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back to Inventory
          </Link>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate>
        <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-sm shadow-xl p-6 space-y-6">
          {apiError && (
            <div className="bg-error-container text-on-error-container text-sm font-medium px-4 py-3 rounded-sm">
              {apiError}
            </div>
          )}

          {/* Section: Basic Info */}
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              Basic Information
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Product Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className={inputCls}
                  placeholder="e.g. Frozen Salmon Fillet"
                />
                {errors.name && formatFieldError(errors.name)}
              </div>
              <div>
                <label className={labelCls}>SKU *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => set("sku", e.target.value)}
                    className={inputCls}
                    placeholder="FF-001 or FP-001"
                  />
                  <button
                    type="button"
                    disabled={!form.category || generatingSku}
                    onClick={() => generateSku(form.category)}
                    title={form.category ? "Auto-generate SKU" : "Select a category first"}
                    className="px-3 py-2.5 bg-surface-container-low dark:bg-slate-700 rounded-sm text-on-surface-variant hover:bg-surface-container-high disabled:opacity-40 transition-all flex-shrink-0"
                  >
                    <span className={`material-symbols-outlined text-base ${generatingSku ? "animate-spin" : ""}`}>auto_awesome</span>
                  </button>
                </div>
                {errors.sku && formatFieldError(errors.sku)}
              </div>
              <div>
                <label className={labelCls}>Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => {
                    set("category", e.target.value);
                    if (e.target.value && !form.sku) generateSku(e.target.value);
                  }}
                  className={inputCls + " appearance-none cursor-pointer"}
                >
                  <option value="">Select category...</option>
                  <option value="frozen_food">Frozen Food</option>
                  <option value="fish_product">Fish Product</option>
                </select>
                {errors.category && formatFieldError(errors.category)}
              </div>
              <div>
                <label className={labelCls}>Sub-category</label>
                <input
                  type="text"
                  value={form.sub_category}
                  onChange={(e) => set("sub_category", e.target.value)}
                  className={inputCls}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className={labelCls}>Unit *</label>
                <input
                  type="text"
                  value={form.unit}
                  onChange={(e) => set("unit", e.target.value)}
                  className={inputCls}
                  placeholder="e.g. kg, pcs, box"
                />
                {errors.unit && formatFieldError(errors.unit)}
              </div>
              <div>
                <label className={labelCls}>Expiry Date</label>
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => set("expiry_date", e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Section: Pricing */}
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              Pricing
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Cost Price (IDR) *</label>
                <input
                  type="number"
                  min="0"
                  value={form.cost_price}
                  onChange={(e) => set("cost_price", e.target.value)}
                  className={inputCls}
                  placeholder="0"
                />
                {errors.cost_price && formatFieldError(errors.cost_price)}
              </div>
              <div>
                <label className={labelCls}>Selling Price (IDR) *</label>
                <input
                  type="number"
                  min="0"
                  value={form.selling_price}
                  onChange={(e) => set("selling_price", e.target.value)}
                  className={inputCls}
                  placeholder="0"
                />
                {errors.selling_price && formatFieldError(errors.selling_price)}
              </div>
            </div>
          </div>

          {/* Section: Stock */}
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-on-surface-variant mb-4 pb-2 border-b border-surface-container-high dark:border-slate-700">
              Stock
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Initial Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  value={form.stock_quantity}
                  onChange={(e) => set("stock_quantity", e.target.value)}
                  className={inputCls}
                />
                {errors.stock_quantity && formatFieldError(errors.stock_quantity)}
              </div>
              <div>
                <label className={labelCls}>Min Stock Level *</label>
                <input
                  type="number"
                  min="0"
                  value={form.min_stock_level}
                  onChange={(e) => set("min_stock_level", e.target.value)}
                  className={inputCls}
                />
                {errors.min_stock_level && formatFieldError(errors.min_stock_level)}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/products"
              className="px-5 py-2.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 text-on-primary dark:text-white font-bold text-sm rounded-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined text-base animate-spin">refresh</span>
                  Saving...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">add</span>
                  Add Product
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
