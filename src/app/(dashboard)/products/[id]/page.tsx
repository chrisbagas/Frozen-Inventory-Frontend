"use client";

import { use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { productService } from "@/services/products";
import type { Product } from "@/types";

type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

function getStockStatus(p: Product): StockStatus {
  if (p.stock_quantity <= 0) return "out_of_stock";
  if (p.stock_quantity <= p.min_stock_level) return "low_stock";
  return "in_stock";
}

const STOCK_STATUS_CONFIG = {
  in_stock: {
    label: "IN STOCK",
    bg: "bg-secondary-container",
    text: "text-on-secondary-container",
  },
  low_stock: {
    label: "LOW STOCK",
    bg: "bg-tertiary-container",
    text: "text-on-tertiary-fixed",
  },
  out_of_stock: {
    label: "OUT OF STOCK",
    bg: "bg-error-container",
    text: "text-on-error-container",
  },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Editable fields
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [minStockLevel, setMinStockLevel] = useState("");
  const [imageEnabled, setImageEnabled] = useState(true);

  useEffect(() => {
    productService
      .getById(id)
      .then((p) => {
        setProduct(p);
        setName(p.name);
        setSku(p.sku);
        setUnit(p.unit);
        setCategory(p.category);
        setSubCategory(p.sub_category ?? "");
        setCostPrice(String(p.cost_price));
        setSellingPrice(String(p.selling_price));
        setMinStockLevel(String(p.min_stock_level));
        setImageEnabled(p.image_enabled);
      })
      .catch(() => setError("Failed to load product"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleImageUpload(file: File) {
    if (!product) return;
    setUploadingImage(true);
    try {
      const res = await productService.uploadImage(product.product_id, file);
      setProduct((prev) => prev ? { ...prev, image_url: res.image_url } : prev);
    } catch {
      setError("Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await productService.update(id, {
        name,
        sku,
        unit,
        category: category as "frozen_food" | "fish_product",
        sub_category: subCategory || undefined,
        cost_price: parseFloat(costPrice),
        selling_price: parseFloat(sellingPrice),
        min_stock_level: parseFloat(minStockLevel),
      });
      setProduct(updated);
    } catch {
      setError("Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-on-surface-variant">Loading product...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-ft-error">{error || "Product not found"}</p>
      </div>
    );
  }

  const status = getStockStatus(product);
  const statusConfig = STOCK_STATUS_CONFIG[status];

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-on-surface-variant hover:text-ft-primary transition-colors mb-3"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Back to Inventory
        </Link>

        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-black text-on-surface tracking-tight">
              {product.name}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              {product.category === "frozen_food" ? "Frozen Food" : "Fish Product"} // SKU: {product.sku}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-container-low text-on-surface-variant text-sm font-bold rounded-sm hover:bg-surface-container-high transition-all"
            >
              Discard
            </Link>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 text-on-primary dark:text-white font-bold text-sm rounded-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base">save</span>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* LEFT COLUMN */}
        <div className="col-span-8 space-y-6">
          {/* Basic Information */}
          <div className="relative bg-surface-container-lowest rounded-xl p-8 overflow-hidden">
            <div className="absolute left-0 top-0 h-full w-1 bg-ft-primary" />
            <h2 className="text-lg font-bold text-on-surface mb-6">Basic Information</h2>

            <div className="space-y-5">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                  Product Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface font-mono focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full appearance-none bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface cursor-pointer focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  >
                    <option value="frozen_food">Frozen Food</option>
                    <option value="fish_product">Fish Product</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    Sub-category
                  </label>
                  <input
                    type="text"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="relative bg-surface-container-lowest rounded-xl p-8 overflow-hidden">
            <div className="absolute left-0 top-0 h-full w-1 bg-tertiary-container" />
            <h2 className="text-lg font-bold text-on-surface mb-6">Pricing &amp; Stock</h2>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    Cost Price
                  </label>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                    Selling Price
                  </label>
                  <input
                    type="number"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                  Current Stock
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={`${product.stock_quantity} ${product.unit}`}
                    readOnly
                    className="flex-1 bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-bold text-on-surface cursor-not-allowed opacity-70 focus:outline-none"
                  />
                  <span
                    className={`inline-block ${statusConfig.bg} ${statusConfig.text} text-[10px] font-black uppercase tracking-wide px-3 py-1.5 rounded-full`}
                  >
                    {statusConfig.label}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-2">
                  Min Stock Level
                </label>
                <input
                  type="number"
                  value={minStockLevel}
                  onChange={(e) => setMinStockLevel(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-sm px-4 py-2.5 text-sm font-medium text-on-surface focus:ring-2 focus:ring-ft-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-4 space-y-6">
          {/* Media Management */}
          <div className="relative bg-surface-container-lowest rounded-xl p-8 overflow-hidden">
            <div className="absolute left-0 top-0 h-full w-1 bg-ft-primary-container" />
            <h2 className="text-lg font-bold text-on-surface mb-6">Media Management</h2>

            <div className="relative aspect-square rounded-lg overflow-hidden mb-5 bg-surface-container-low">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  width={400}
                  height={400}
                  className={`w-full h-full object-cover ${!imageEnabled ? "grayscale" : ""}`}
                  unoptimized
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-6xl opacity-30">
                    image
                  </span>
                </div>
              )}
              {!imageEnabled && (
                <div className="absolute inset-0 bg-on-surface/40 flex items-center justify-center">
                  <span className="bg-surface-container-highest/90 text-on-surface text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full">
                    Hidden from App
                  </span>
                </div>
              )}
            </div>

            {/* Upload button */}
            <label className="flex items-center justify-center gap-2 w-full py-2.5 mb-4 bg-surface-container-low rounded-sm cursor-pointer hover:bg-surface-container-high transition-all text-sm font-bold text-on-surface-variant">
              {uploadingImage ? (
                <><span className="material-symbols-outlined text-base animate-spin">refresh</span>Uploading...</>
              ) : (
                <><span className="material-symbols-outlined text-base">upload</span>Upload Image</>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingImage}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file);
                  e.target.value = "";
                }}
              />
            </label>

            <div className="flex items-center justify-between mb-5">
              <span className="text-sm font-medium text-on-surface">
                Image Visible in App
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={imageEnabled}
                onClick={() => setImageEnabled(!imageEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
                  imageEnabled ? "bg-ft-primary" : "bg-surface-container-high"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out mt-0.5 ${
                    imageEnabled ? "translate-x-5 ml-0.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Info Widget */}
          <div className="bg-ft-primary-container rounded-xl p-8 text-on-primary-container">
            <h2 className="text-lg font-bold mb-5">Details</h2>

            <div className="space-y-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] font-bold opacity-70">
                  Expiry Date
                </p>
                <p className="text-sm font-bold mt-0.5">
                  {product.expiry_date ?? "Not set"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] font-bold opacity-70">
                  Last Updated
                </p>
                <p className="text-sm font-bold mt-0.5">
                  {new Date(product.updated_at).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] font-bold opacity-70">
                  Created
                </p>
                <p className="text-sm font-bold mt-0.5">
                  {new Date(product.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
