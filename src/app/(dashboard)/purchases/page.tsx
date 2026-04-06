"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { purchaseService, type PurchaseFilters } from "@/services/purchases";
import type { Purchase } from "@/types";
import { downloadCSV, fmtIDR, fmtDate, printTable as sharedPrintTable } from "@/lib/export-utils";

const formatCurrency = fmtIDR;
const formatDate = fmtDate;

function exportPurchaseCSV(purchases: Purchase[]) {
  const headers = [
    "Purchase Date", "Purchase ID", "Reference No",
    "Supplier", "Supplier Contact", "Notes",
    "Item #", "SKU", "Product Name", "Qty", "Unit Cost (IDR)", "Line Total (IDR)",
    "Expiry Date", "Purchase Total (IDR)",
  ];
  const rows: (string | number | null)[][] = [];
  purchases.forEach((p) => {
    const { date } = fmtDate(p.purchase_date);
    if (p.items.length === 0) {
      rows.push([date, p.purchase_id, p.reference_no ?? "", p.supplier_name, p.supplier_contact ?? "", p.notes ?? "", "", "", "", "", "", "", "", p.total_cost]);
    } else {
      p.items.forEach((item, idx) => {
        rows.push([
          idx === 0 ? date : "",
          idx === 0 ? p.purchase_id : "",
          idx === 0 ? (p.reference_no ?? "") : "",
          idx === 0 ? p.supplier_name : "",
          idx === 0 ? (p.supplier_contact ?? "") : "",
          idx === 0 ? (p.notes ?? "") : "",
          idx + 1,
          item.product_sku ?? "",
          item.product_name ?? item.product_id,
          item.quantity,
          item.unit_cost,
          item.line_total,
          item.expiry_date ?? "",
          idx === 0 ? p.total_cost : "",
        ]);
      });
    }
  });
  downloadCSV(headers, rows, `purchases-${new Date().toISOString().slice(0, 10)}.csv`);
}

function printPurchaseTable(purchases: Purchase[], currentPage: number) {
  // uses sharedPrintTable from export-utils
  const grandTotal = purchases.reduce((s, p) => s + p.total_cost, 0);
  const printRows = purchases.flatMap((p) => {
    const { date, time } = fmtDate(p.purchase_date);
    const parentRow = {
      cells: [
        `${date} ${time}`,
        p.reference_no ?? "-",
        `${p.supplier_name}${p.supplier_contact ? ` / ${p.supplier_contact}` : ""}`,
        String(p.items.length),
        "",
        fmtIDR(p.total_cost),
      ],
      aligns: ["left","left","left","right","right","right"] as ("left"|"right")[],
    };
    const itemRows = p.items.map((item) => ({
      cells: [
        `${item.product_sku ?? ""} — ${item.product_name ?? item.product_id}`,
        `SKU: ${item.product_sku ?? "-"}`,
        item.expiry_date ? `Exp: ${item.expiry_date}` : "",
        String(item.quantity),
        fmtIDR(item.unit_cost),
        fmtIDR(item.line_total),
      ],
      aligns: ["left","left","left","right","right","right"] as ("left"|"right")[],
      sub: true,
    }));
    return [parentRow, ...itemRows];
  });

  sharedPrintTable({
    title: `Purchase History — Page ${currentPage}`,
    subtitle: `Generated: ${new Date().toLocaleString()} | ${purchases.length} purchases`,
    headers: [
      { label: "Date / Time" },
      { label: "Reference No" },
      { label: "Supplier" },
      { label: "Items", align: "right" },
      { label: "Unit Cost", align: "right" },
      { label: "Total Cost", align: "right" },
    ],
    rows: printRows,
    footerRows: [{ labelColspan: 5, label: "Grand Total:", value: fmtIDR(grandTotal) }],
  });
}

const inputCls =
  "rounded-lg border border-ft-outline/30 bg-surface-container-lowest dark:bg-slate-800 px-3 py-2 text-sm text-on-surface dark:text-slate-100 outline-none focus:ring-2 focus:ring-ft-primary/40 transition";

export default function PurchaseHistoryPage() {
  const router = useRouter();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Filters
  const [supplierInput, setSupplierInput] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [suppliers, setSuppliers] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    purchaseService.getSuppliers().then((s) => setSuppliers(s.map((x) => x.supplier_name))).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const filters: PurchaseFilters = { page: currentPage, page_size: pageSize };
    if (supplierFilter) filters.supplier_name = supplierFilter;
    if (dateFrom) filters.date_from = dateFrom;
    if (dateTo) filters.date_to = dateTo + "T23:59:59";

    purchaseService
      .list(filters)
      .then((res) => {
        setPurchases(res.items);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPage, supplierFilter, dateFrom, dateTo]);

  function applySupplier(name: string) {
    setSupplierInput(name);
    setSupplierFilter(name);
    setShowSuggestions(false);
    setCurrentPage(1);
  }

  function clearFilters() {
    setSupplierInput("");
    setSupplierFilter("");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }

  const totalPages = Math.ceil(total / pageSize);
  const totalSpend = purchases.reduce((sum, p) => sum + p.total_cost, 0);

  const filteredSuggestions = suppliers.filter((s) =>
    s.toLowerCase().includes(supplierInput.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 dark:bg-slate-900">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-on-surface dark:text-slate-100 tracking-tight">
            Purchase History
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant dark:text-slate-400">
            Track and manage all incoming purchase orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportPurchaseCSV(purchases)}
            className="p-2.5 rounded-xl border border-ft-outline/40 bg-surface-container-low dark:bg-slate-700 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-slate-600 transition"
            title="Export CSV"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
          </button>
          <button
            onClick={() => printPurchaseTable(purchases, currentPage)}
            className="p-2.5 rounded-xl border border-ft-outline/40 bg-surface-container-low dark:bg-slate-700 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-slate-600 transition"
            title="Print"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
          </button>
          <button
            onClick={() => router.push("/purchases/add")}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 px-5 py-2.5 text-sm font-semibold text-on-primary dark:text-white shadow-md transition hover:opacity-90 active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Record Purchase
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface-container-low dark:bg-slate-800 p-4 rounded-xl flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1 relative">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">
            Supplier
          </label>
          <input
            type="text"
            value={supplierInput}
            onChange={(e) => { setSupplierInput(e.target.value); setShowSuggestions(true); }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Filter by supplier..."
            className={inputCls + " w-52"}
          />
          {showSuggestions && filteredSuggestions.length > 0 && (
            <div className="absolute top-full mt-1 z-10 w-52 bg-surface-container-lowest dark:bg-slate-700 border border-ft-outline/30 dark:border-slate-600 rounded-lg shadow-lg overflow-hidden">
              {filteredSuggestions.slice(0, 6).map((s) => (
                <button
                  key={s}
                  onMouseDown={() => applySupplier(s)}
                  className="w-full text-left px-3 py-2 text-sm text-on-surface dark:text-slate-100 hover:bg-surface-container-low dark:hover:bg-slate-600 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Date From</label>
          <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }} className={inputCls} />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Date To</label>
          <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }} className={inputCls} />
        </div>

        <div className="flex items-end gap-2">
          <button
            onClick={() => { setSupplierFilter(supplierInput); setCurrentPage(1); }}
            className="px-4 py-2 rounded-lg bg-ft-primary dark:bg-slate-600 text-on-primary dark:text-white text-sm hover:opacity-90 transition"
          >
            Apply
          </button>
          {(supplierFilter || dateFrom || dateTo) && (
            <button onClick={clearFilters} className="px-4 py-2 rounded-lg text-sm text-on-surface-variant dark:text-slate-400 hover:text-ft-error dark:hover:text-red-400 transition flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">close</span> Clear
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="border-l-2 border-ft-primary bg-surface-container-lowest dark:bg-slate-800 p-6 rounded-md shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Total Purchases</p>
          <p className="mt-2 text-3xl font-bold text-on-surface dark:text-slate-100">{total}</p>
        </div>
        <div className="border-l-2 border-tertiary-container bg-surface-container-lowest dark:bg-slate-800 p-6 rounded-md shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Suppliers (Page)</p>
          <p className="mt-2 text-3xl font-bold text-on-surface dark:text-slate-100">
            {new Set(purchases.map((p) => p.supplier_name)).size}
          </p>
        </div>
        <div className="border-l-2 border-ft-primary-container bg-surface-container-lowest dark:bg-slate-800 p-6 rounded-md shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Total Spend (Page)</p>
          <p className="mt-2 text-3xl font-bold text-on-surface dark:text-slate-100">{formatCurrency(totalSpend)}</p>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-md shadow-sm overflow-hidden">
        <div className="bg-surface-container-low dark:bg-slate-700">
          <div className="grid grid-cols-[1fr_1fr_1.5fr_0.8fr_1fr_1fr] gap-4 px-6 py-3">
            {["Date / Time", "Reference", "Supplier", "Items", "Total Cost", "Actions"].map((header) => (
              <span key={header} className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">
                {header}
              </span>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-8 text-center text-on-surface-variant dark:text-slate-400">Loading purchases...</div>
        ) : purchases.length === 0 ? (
          <div className="px-6 py-8 text-center text-on-surface-variant dark:text-slate-400">No purchases found</div>
        ) : (
          purchases.map((row) => {
            const { date, time } = formatDate(row.purchase_date);
            return (
              <div
                key={row.purchase_id}
                className="grid grid-cols-[1fr_1fr_1.5fr_0.8fr_1fr_1fr] gap-4 px-6 py-4 border-b border-surface-container-low dark:border-slate-700 transition hover:bg-surface-container-low/50 dark:hover:bg-slate-700/50"
              >
                <div>
                  <p className="text-sm font-medium text-on-surface dark:text-slate-100">{date}</p>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">{time}</p>
                </div>
                <div className="flex items-center">
                  <span className="text-sm font-semibold text-ft-primary dark:text-blue-300">{row.reference_no ?? "-"}</span>
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-sm text-on-surface dark:text-slate-100">{row.supplier_name}</span>
                  {row.supplier_contact && (
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">{row.supplier_contact}</span>
                  )}
                </div>
                <div className="flex items-center">
                  <span className="text-sm text-on-surface dark:text-slate-100">{row.items.length} Items</span>
                </div>
                <div className="flex items-center">
                  <span className="text-sm font-semibold text-on-surface dark:text-slate-100">{formatCurrency(row.total_cost)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button className="text-xs font-medium text-ft-primary dark:text-blue-300 hover:underline">
                    View Details
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-on-surface-variant dark:text-slate-400">
            Showing {(currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, total)} of {total} purchases
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface-variant transition hover:bg-surface-container-low dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold transition ${
                  currentPage === page
                    ? "bg-ft-primary dark:bg-slate-600 text-on-primary dark:text-white"
                    : "text-on-surface-variant dark:text-slate-400 hover:bg-surface-container-low dark:hover:bg-slate-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface-variant transition hover:bg-surface-container-low dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
