"use client";

import { useEffect, useState } from "react";
import { stockService, type StockMovementFilters } from "@/services/stock";
import type { StockMovement } from "@/types";
import { downloadCSV, fmtDate, printTable as sharedPrintTable } from "@/lib/export-utils";

const typeConfig: Record<string, { accent: string; badge: string; label: string }> = {
  sale: {
    accent: "bg-red-500",
    badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    label: "Sale",
  },
  purchase: {
    accent: "bg-green-500",
    badge: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    label: "Purchase",
  },
  manual_adjustment: {
    accent: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    label: "Adjustment",
  },
};

const formatDate = fmtDate;

function exportStockCSV(movements: StockMovement[]) {
  const headers = [
    "Date", "Time", "Movement ID",
    "SKU", "Product Name",
    "Type",
    "Source ID (Sale/Purchase ID)", "Reference No", "Customer / Supplier",
    "Qty Change", "Resulting Balance",
    "Notes",
  ];
  const rows = movements.map((m) => {
    const { date, time } = fmtDate(m.created_at);
    const sign = m.quantity_change > 0 ? `+${m.quantity_change}` : String(m.quantity_change);
    return [
      date, time, m.id,
      m.product_sku ?? "",
      m.product_name ?? "",
      m.source_type,
      m.source_id ?? "",
      m.source_reference ?? "",
      m.party_name ?? "",
      sign,
      m.resulting_balance,
      m.reason ?? "",
    ];
  });
  downloadCSV(headers, rows, `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`);
}

function printStockTable(movements: StockMovement[], currentPage: number, filters: { sourceType: string; productSearch: string; dateFrom: string; dateTo: string }) {
  sharedPrintTable({
    title: "Stock Movements Log",
    subtitle: `Generated: ${new Date().toLocaleString()} | ${movements.length} records | Type: ${filters.sourceType} | Product: "${filters.productSearch || "all"}" | Date: ${filters.dateFrom || "any"} – ${filters.dateTo || "any"}`,
    headers: [
      { label: "Date / Time" },
      { label: "SKU" },
      { label: "Product" },
      { label: "Type" },
      { label: "Reference No" },
      { label: "Customer / Supplier" },
      { label: "Qty Change", align: "right" },
      { label: "Balance", align: "right" },
      { label: "Notes" },
    ],
    rows: movements.map((m) => {
      const { date, time } = fmtDate(m.created_at);
      const sign = m.quantity_change > 0 ? `+${m.quantity_change}` : String(m.quantity_change);
      return {
        cells: [
          `${date} ${time}`,
          m.product_sku ?? "-",
          m.product_name ?? "Unknown",
          typeConfig[m.source_type]?.label ?? m.source_type,
          m.source_reference ?? "-",
          m.party_name ?? "-",
          sign,
          String(m.resulting_balance),
          m.reason ?? "-",
        ],
        aligns: ["left","left","left","left","left","left","right","right","left"] as ("left"|"right")[],
      };
    }),
  });
}

const inputCls =
  "rounded-lg border border-ft-outline/30 bg-surface-container-lowest dark:bg-slate-800 px-3 py-2 text-sm text-on-surface dark:text-slate-100 outline-none focus:ring-2 focus:ring-ft-primary/40 transition";

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Filters
  const [sourceType, setSourceType] = useState("all");
  const [productSearch, setProductSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [pendingProduct, setPendingProduct] = useState("");

  useEffect(() => {
    setLoading(true);
    const filters: StockMovementFilters = { page: currentPage, page_size: pageSize };
    if (sourceType !== "all") filters.source_type = sourceType;
    if (productSearch) filters.product_name = productSearch;
    if (dateFrom) filters.date_from = dateFrom;
    if (dateTo) filters.date_to = dateTo + "T23:59:59";

    stockService
      .getMovements(filters)
      .then((res) => {
        setMovements(res.items);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPage, sourceType, productSearch, dateFrom, dateTo]);

  function applyProductSearch() {
    setProductSearch(pendingProduct);
    setCurrentPage(1);
  }

  function clearFilters() {
    setSourceType("all");
    setPendingProduct("");
    setProductSearch("");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }

  const totalPages = Math.ceil(total / pageSize);
  const totalInflow = movements.filter((m) => m.quantity_change > 0).reduce((s, m) => s + m.quantity_change, 0);
  const totalOutflow = movements.filter((m) => m.quantity_change < 0).reduce((s, m) => s + Math.abs(m.quantity_change), 0);

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 dark:bg-slate-900">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Auditing &amp; Compliance
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-on-surface dark:text-slate-100 tracking-tight">
            Stock Movements Log
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => printStockTable(movements, currentPage, { sourceType, productSearch, dateFrom, dateTo })}
            className="inline-flex items-center gap-2 rounded-xl border border-ft-outline/40 bg-surface-container-low dark:bg-slate-700 px-5 py-2.5 text-sm font-semibold text-on-surface dark:text-slate-100 transition hover:bg-surface-container-high dark:hover:bg-slate-600"
          >
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            Export PDF
          </button>
          <button
            onClick={() => exportStockCSV(movements)}
            className="inline-flex items-center gap-2 rounded-xl bg-ft-primary dark:bg-slate-700 px-5 py-2.5 text-sm font-semibold text-on-primary dark:text-slate-100 transition hover:opacity-90 dark:hover:bg-slate-600"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-surface-container-low dark:bg-slate-800 p-4 rounded-xl flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Movement Type
          </label>
          <select
            value={sourceType}
            onChange={(e) => { setSourceType(e.target.value); setCurrentPage(1); }}
            className={inputCls}
          >
            <option value="all">All Types</option>
            <option value="sale">Sale</option>
            <option value="purchase">Purchase</option>
            <option value="manual_adjustment">Adjustment</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Product Name
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={pendingProduct}
              onChange={(e) => setPendingProduct(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && applyProductSearch()}
              placeholder="Search product..."
              className={inputCls}
            />
            <button
              onClick={applyProductSearch}
              className="px-3 py-2 rounded-lg bg-ft-primary dark:bg-slate-600 text-on-primary dark:text-slate-100 text-sm hover:opacity-90 transition"
            >
              <span className="material-symbols-outlined text-[16px]">search</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Date From
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Date To
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
            className={inputCls}
          />
        </div>

        {(sourceType !== "all" || productSearch || dateFrom || dateTo) && (
          <button
            onClick={clearFilters}
            className="self-end px-4 py-2 rounded-lg text-sm text-on-surface-variant hover:text-ft-error dark:text-slate-400 dark:hover:text-red-400 transition flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
            Clear
          </button>
        )}
      </div>

      {/* Log Table */}
      <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="bg-surface-container-low dark:bg-slate-700">
                {["Date & Time", "Product", "Type", "Quantity", "Balance", "Notes"].map((h) => (
                  <th key={h} className={`px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-400 ${h === "Quantity" || h === "Balance" ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ft-outline/10 dark:divide-slate-700">
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant dark:text-slate-400">Loading movements...</td></tr>
              ) : movements.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant dark:text-slate-400">No stock movements found</td></tr>
              ) : (
                movements.map((row) => {
                  const cfg = typeConfig[row.source_type] ?? typeConfig.manual_adjustment;
                  const isOutflow = row.quantity_change < 0;
                  const { date, time } = formatDate(row.created_at);
                  return (
                    <tr key={row.id} className="relative transition hover:bg-surface-container-highest/30 dark:hover:bg-slate-700/50">
                      <td className="relative px-5 py-4">
                        <div className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${cfg.accent}`} />
                        <p className="text-sm font-medium text-on-surface dark:text-slate-100">{date}</p>
                        <p className="text-[10px] text-on-surface-variant dark:text-slate-400">{time}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-on-surface dark:text-slate-100">{row.product_name ?? "Unknown"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className={`text-sm font-semibold ${isOutflow ? "text-red-500" : "text-green-600 dark:text-green-400"}`}>
                          {isOutflow ? "" : "+"}{row.quantity_change}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="text-sm font-mono text-on-surface dark:text-slate-100">{row.resulting_balance}</span>
                      </td>
                      <td className="px-5 py-4 max-w-[220px]">
                        <p className="text-sm italic text-on-surface-variant dark:text-slate-400 truncate">{row.reason ?? "-"}</p>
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-on-surface-variant dark:text-slate-400">
            Showing{" "}
            <span className="font-semibold text-on-surface dark:text-slate-100">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, total)}</span>{" "}
            of <span className="font-semibold text-on-surface dark:text-slate-100">{total}</span> movements
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-container-high dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg px-2 text-sm font-medium transition ${
                  currentPage === page
                    ? "bg-ft-primary dark:bg-slate-600 text-on-primary dark:text-white shadow-sm"
                    : "text-on-surface-variant dark:text-slate-400 hover:bg-surface-container-high dark:hover:bg-slate-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-container-high dark:hover:bg-slate-700 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      )}

      {/* Summary Bento Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl bg-ft-primary dark:bg-slate-700 p-6 text-on-primary dark:text-white">
          <span className="material-symbols-outlined absolute -right-3 -top-3 text-[96px] opacity-10">trending_up</span>
          <p className="text-[10px] font-semibold uppercase tracking-widest opacity-80">Total Inflow (Page)</p>
          <p className="mt-2 text-4xl font-extrabold">{totalInflow}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-6 shadow-sm">
          <span className="material-symbols-outlined absolute -right-3 -top-3 text-[96px] text-on-surface opacity-5">trending_down</span>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Total Outflow (Page)</p>
          <p className="mt-2 text-4xl font-extrabold text-on-surface dark:text-slate-100">{totalOutflow}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-6 shadow-sm">
          <span className="material-symbols-outlined absolute -right-3 -top-3 text-[96px] text-on-surface opacity-5">swap_horiz</span>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Total Movements</p>
          <p className="mt-2 text-4xl font-extrabold text-on-surface dark:text-slate-100">{total}</p>
        </div>
      </div>
    </div>
  );
}
