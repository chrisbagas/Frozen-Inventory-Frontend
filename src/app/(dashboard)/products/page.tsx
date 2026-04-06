"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { productService, type ProductFilters } from "@/services/products";
import type { Product } from "@/types";
import { downloadCSV, fmtIDR, printTable as sharedPrintTable } from "@/lib/export-utils";

type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

function getStockStatus(product: Product): StockStatus {
  if (product.stock_quantity <= 0) return "out_of_stock";
  if (product.stock_quantity <= product.min_stock_level) return "low_stock";
  return "in_stock";
}

const STATUS_CONFIG: Record<
  StockStatus,
  { label: string; bg: string; text: string; accent: string; barColor: string }
> = {
  in_stock: {
    label: "IN STOCK",
    bg: "bg-secondary-container",
    text: "text-on-secondary-container",
    accent: "bg-ft-secondary",
    barColor: "bg-ft-secondary",
  },
  low_stock: {
    label: "LOW STOCK",
    bg: "bg-tertiary-container",
    text: "text-on-tertiary",
    accent: "bg-ft-tertiary",
    barColor: "bg-ft-tertiary",
  },
  out_of_stock: {
    label: "OUT OF STOCK",
    bg: "bg-error-container",
    text: "text-on-error-container",
    accent: "bg-ft-error",
    barColor: "bg-ft-error",
  },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [currentPage, setCurrentPage] = useState(1);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const pageSize = 10;

  useEffect(() => {
    setLoading(true);
    const filters: ProductFilters = {
      page: currentPage,
      page_size: pageSize,
    };
    if (category !== "all") filters.category = category;
    if (search) filters.search = search;

    productService
      .list(filters)
      .then((res) => {
        setProducts(res.items);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPage, category, search]);

  const totalPages = Math.ceil(total / pageSize);
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, total);

  function exportProductCSV() {
    const headers = [
      "SKU", "Product Name", "Category", "Sub-Category", "Unit",
      "Cost Price (IDR)", "Selling Price (IDR)", "Margin (IDR)",
      "Stock Qty", "Min Stock Level", "Stock Valuation (IDR)",
      "Expiry Date", "Status",
    ];
    const rows = products.map((p) => {
      const status = p.stock_quantity <= 0 ? "Out of Stock" : p.stock_quantity <= p.min_stock_level ? "Low Stock" : "In Stock";
      return [
        p.sku,
        p.name,
        p.category === "frozen_food" ? "Frozen Food" : "Fish Product",
        p.sub_category ?? "",
        p.unit,
        p.cost_price,
        p.selling_price,
        p.selling_price - p.cost_price,
        p.stock_quantity,
        p.min_stock_level,
        p.stock_quantity * p.cost_price,
        p.expiry_date ?? "",
        status,
      ];
    });
    downloadCSV(headers, rows, `products-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  function printProducts() {
    const totalVal = products.reduce((s, p) => s + p.stock_quantity * p.cost_price, 0);
    sharedPrintTable({
      title: `Product Inventory — Page ${currentPage}`,
      subtitle: `Generated: ${new Date().toLocaleString()} | ${products.length} products | Category: ${category} | Search: "${search || "all"}"`,
      headers: [
        { label: "SKU" },
        { label: "Product Name" },
        { label: "Category" },
        { label: "Unit" },
        { label: "Cost Price", align: "right" },
        { label: "Selling Price", align: "right" },
        { label: "Margin", align: "right" },
        { label: "Stock Qty", align: "right" },
        { label: "Min Level", align: "right" },
        { label: "Valuation", align: "right" },
        { label: "Expiry" },
        { label: "Status" },
      ],
      rows: products.map((p) => {
        const status = p.stock_quantity <= 0 ? "Out of Stock" : p.stock_quantity <= p.min_stock_level ? "Low Stock" : "In Stock";
        return {
          cells: [
            p.sku,
            p.name + (p.sub_category ? ` (${p.sub_category})` : ""),
            p.category === "frozen_food" ? "Frozen Food" : "Fish Product",
            p.unit,
            fmtIDR(p.cost_price),
            fmtIDR(p.selling_price),
            fmtIDR(p.selling_price - p.cost_price),
            String(p.stock_quantity),
            String(p.min_stock_level),
            fmtIDR(p.stock_quantity * p.cost_price),
            p.expiry_date ?? "-",
            status,
          ],
          aligns: ["left","left","left","left","right","right","right","right","right","right","left","left"],
        };
      }),
      footerRows: [
        { labelColspan: 9, label: "Total Page Valuation:", value: fmtIDR(totalVal) },
      ],
    });
  }

  // Compute footer metrics from loaded data
  const totalValuation = products.reduce(
    (sum, p) => sum + p.stock_quantity * p.cost_price,
    0
  );
  const lowStockCount = products.filter(
    (p) => p.stock_quantity <= p.min_stock_level && p.stock_quantity > 0
  ).length;

  return (
    <div className="flex-1 p-6 space-y-6 dark:bg-slate-900">
      {/* Product Preview Modal */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
            {/* Image */}
            <div className="relative aspect-video bg-surface-container-low dark:bg-slate-700 overflow-hidden">
              {previewProduct.image_url ? (
                <img
                  src={previewProduct.image_url}
                  alt={previewProduct.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-6xl text-on-surface-variant/30">image</span>
                </div>
              )}
              <button
                onClick={() => setPreviewProduct(null)}
                className="absolute top-2 right-2 p-1.5 bg-black/40 rounded-full text-white hover:bg-black/60 transition-colors"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
              <span className={`absolute bottom-2 left-2 text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${STATUS_CONFIG[getStockStatus(previewProduct)].bg} ${STATUS_CONFIG[getStockStatus(previewProduct)].text}`}>
                {STATUS_CONFIG[getStockStatus(previewProduct)].label}
              </span>
            </div>
            {/* Info */}
            <div className="p-5">
              <p className="text-xs font-mono text-on-surface-variant">{previewProduct.sku}</p>
              <h3 className="text-lg font-black text-on-surface dark:text-slate-100 mt-0.5">{previewProduct.name}</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">{previewProduct.category === "frozen_food" ? "Frozen Food" : "Fish Product"}</p>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">Cost</p>
                  <p className="text-sm font-bold text-on-surface dark:text-slate-100">{formatCurrency(previewProduct.cost_price)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">Selling</p>
                  <p className="text-sm font-bold text-on-surface dark:text-slate-100">{formatCurrency(previewProduct.selling_price)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">Stock</p>
                  <p className="text-sm font-bold text-on-surface dark:text-slate-100">{previewProduct.stock_quantity} {previewProduct.unit}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">Min Level</p>
                  <p className="text-sm font-bold text-on-surface dark:text-slate-100">{previewProduct.min_stock_level} {previewProduct.unit}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Link
                  href={`/products/${previewProduct.product_id}`}
                  className="flex-1 text-center py-2 bg-ft-primary text-on-primary text-xs font-bold rounded-lg hover:opacity-90 transition-opacity"
                >
                  Edit Product
                </Link>
                <button
                  onClick={() => setPreviewProduct(null)}
                  className="px-4 py-2 bg-surface-container-low dark:bg-slate-700 text-on-surface-variant text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div>
        <p className="text-[10px] uppercase tracking-[0.15em] font-bold text-on-surface-variant mb-1">
          Inventory{" "}
          <span className="text-ft-primary">&gt;</span>{" "}
          Product Catalog
        </p>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-on-surface tracking-tight">
            System Inventory
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/products/add")}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 text-on-primary dark:text-white font-bold text-sm rounded-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-base">add</span>
              Add Product
            </button>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-4 gap-4">
        <div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full appearance-none bg-surface-container-low text-on-surface text-sm font-medium px-4 py-2.5 rounded-sm border-none cursor-pointer focus:ring-2 focus:ring-ft-primary/20 transition-all"
          >
            <option value="all">All Categories</option>
            <option value="frozen_food">Frozen Food</option>
            <option value="fish_product">Fish Product</option>
          </select>
        </div>
        <div className="col-span-2">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-surface-container-low text-on-surface text-sm font-medium px-4 py-2.5 rounded-sm border-none focus:ring-2 focus:ring-ft-primary/20 transition-all"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={exportProductCSV}
            title="Export CSV"
            className="p-2.5 bg-surface-container-low rounded-sm hover:bg-surface-container-high transition-all text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-lg">download</span>
          </button>
          <button
            onClick={printProducts}
            title="Print"
            className="p-2.5 bg-surface-container-low rounded-sm hover:bg-surface-container-high transition-all text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-lg">print</span>
          </button>
        </div>
      </div>

      {/* Inventory Data Table */}
      <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-sm shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-container-low dark:bg-slate-700">
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Name &amp; SKU
                </th>
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Category
                </th>
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Unit / Price
                </th>
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Stock Level
                </th>
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Status
                </th>
                <th className="text-[10px] uppercase tracking-[0.05em] font-bold text-on-secondary-container px-4 py-3 text-left">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-on-surface-variant">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-on-surface-variant">
                    No products found
                  </td>
                </tr>
              ) : (
                products.map((product, index) => {
                  const status = getStockStatus(product);
                  const config = STATUS_CONFIG[status];
                  const stockPercent =
                    product.min_stock_level > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (product.stock_quantity / product.min_stock_level) * 100
                          )
                        )
                      : product.stock_quantity > 0
                        ? 100
                        : 0;

                  return (
                    <tr
                      key={product.product_id}
                      className={`hover:bg-surface-container-highest transition-colors ${
                        index % 2 === 1 ? "bg-surface-container-low/30" : ""
                      }`}
                    >
                      {/* Name & SKU */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-[2px] rounded-full self-stretch ${config.accent}`}
                          />
                          <div>
                            <Link
                              href={`/products/${product.product_id}`}
                              className="text-sm font-bold text-on-surface hover:text-ft-primary transition-colors"
                            >
                              {product.name}
                            </Link>
                            <p className="text-[11px] font-mono text-on-surface-variant mt-0.5">
                              {product.sku}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        <span className="inline-block bg-surface-container-high text-on-surface-variant text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full">
                          {product.category === "frozen_food"
                            ? "Frozen Food"
                            : "Fish Product"}
                        </span>
                      </td>

                      {/* Unit / Price */}
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-bold text-on-surface">
                            {product.unit} / {formatCurrency(product.selling_price)}
                          </p>
                          <p className="text-[10px] text-on-surface-variant mt-0.5">
                            Cost: {formatCurrency(product.cost_price)}
                          </p>
                        </div>
                      </td>

                      {/* Stock Level */}
                      <td className="px-4 py-3">
                        <div className="w-28">
                          <p className="text-sm font-bold text-on-surface">
                            {product.stock_quantity}
                          </p>
                          <div className="w-full h-1 bg-surface-container-high rounded-full mt-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${config.barColor}`}
                              style={{ width: `${stockPercent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block ${config.bg} ${config.text} text-[10px] font-black uppercase tracking-wide px-3 py-1 rounded-full`}
                        >
                          {config.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewProduct(product)}
                            className="p-1.5 rounded hover:bg-surface-container-high transition-colors text-on-surface-variant"
                            title="Quick View"
                          >
                            <span className="material-symbols-outlined text-base">visibility</span>
                          </button>
                          <Link
                            href={`/products/${product.product_id}`}
                            className="p-1.5 rounded hover:bg-surface-container-high transition-colors text-on-surface-variant"
                            title="Edit"
                          >
                            <span className="material-symbols-outlined text-base">edit</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-on-surface-variant font-medium">
            Displaying{" "}
            <span className="font-bold text-on-surface">
              {startItem}-{endItem}
            </span>{" "}
            of <span className="font-bold text-on-surface">{total}</span> Products
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="w-8 h-8 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high transition-colors text-sm disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-base">
                chevron_left
              </span>
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(
              (page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 flex items-center justify-center rounded text-xs font-bold transition-all ${
                    currentPage === page
                      ? "bg-ft-primary text-on-primary shadow-md"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {page}
                </button>
              )
            )}
            {totalPages > 5 && (
              <>
                <span className="w-8 h-8 flex items-center justify-center text-on-surface-variant text-xs">
                  ...
                </span>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  className={`w-8 h-8 flex items-center justify-center rounded text-xs font-bold transition-all ${
                    currentPage === totalPages
                      ? "bg-ft-primary text-on-primary shadow-md"
                      : "text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {totalPages}
                </button>
              </>
            )}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="w-8 h-8 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high transition-colors text-sm disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-base">
                chevron_right
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Footer Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="relative bg-ft-primary-container rounded-sm p-5 overflow-hidden">
          <span className="material-symbols-outlined absolute -right-3 -bottom-3 text-[80px] text-white/10 pointer-events-none">
            account_balance
          </span>
          <p className="text-[10px] uppercase tracking-[0.1em] font-bold text-white/70 mb-1">
            Page Valuation
          </p>
          <p className="text-2xl font-black text-white tracking-tight">
            {formatCurrency(totalValuation)}
          </p>
          <p className="text-[10px] text-white/50 mt-1">
            Cost value of displayed items
          </p>
        </div>

        <div className="relative bg-tertiary-container rounded-sm p-5 overflow-hidden">
          <span className="material-symbols-outlined absolute -right-3 -bottom-3 text-[80px] text-white/10 pointer-events-none">
            warning
          </span>
          <p className="text-[10px] uppercase tracking-[0.1em] font-bold text-white/70 mb-1">
            Low Stock
          </p>
          <p className="text-2xl font-black text-white tracking-tight">
            {lowStockCount} Items
          </p>
          <p className="text-[10px] text-white/50 mt-1">
            On this page requiring attention
          </p>
        </div>

        <div className="relative bg-secondary-container rounded-sm p-5 overflow-hidden">
          <span className="material-symbols-outlined absolute -right-3 -bottom-3 text-[80px] text-on-surface/10 pointer-events-none">
            inventory_2
          </span>
          <p className="text-[10px] uppercase tracking-[0.1em] font-bold text-on-surface-variant mb-1">
            Total Products
          </p>
          <p className="text-2xl font-black text-on-surface tracking-tight">
            {total}
          </p>
          <p className="text-[10px] text-on-surface-variant/70 mt-1">
            Across all categories
          </p>
        </div>
      </div>
    </div>
  );
}
