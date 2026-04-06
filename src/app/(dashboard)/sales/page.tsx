"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saleService, type SaleFilters } from "@/services/sales";
import type { Sale } from "@/types";
import { downloadCSV, fmtIDR, fmtDate, printTable as sharedPrintTable } from "@/lib/export-utils";

// local aliases for use in JSX
const formatCurrency = fmtIDR;
const formatDate = fmtDate;

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  pending:   { label: "Pending",   bg: "bg-tertiary-container", text: "text-white" },
  completed: { label: "Completed", bg: "bg-secondary-container", text: "text-on-surface" },
  voided:    { label: "Voided",    bg: "bg-error-container", text: "text-on-error-container" },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.completed;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  );
}

function SaleDetailModal({ sale, onClose, onStatusChange }: {
  sale: Sale;
  onClose: () => void;
  onStatusChange: (id: string, status: "pending" | "completed" | "voided") => void;
}) {
  const { date, time } = formatDate(sale.sale_date);
  const [updating, setUpdating] = useState(false);

  async function handleStatus(s: "pending" | "completed" | "voided") {
    setUpdating(true);
    try {
      await onStatusChange(sale.sale_id, s);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container-low dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-on-surface dark:text-slate-100">Sale Details</h2>
            <p className="text-xs text-on-surface-variant">{date} {time}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-container-high dark:hover:bg-slate-700 transition-colors">
            <span className="material-symbols-outlined text-on-surface-variant">close</span>
          </button>
        </div>

        {/* Info */}
        <div className="px-6 py-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-1">Reference</p>
            <p className="text-sm font-semibold text-ft-primary">{sale.reference_no ?? "-"}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-1">Customer</p>
            <p className="text-sm text-on-surface dark:text-slate-100">{sale.customer_name ?? "Walk-in"}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-1">Status</p>
            <StatusBadge status={sale.status} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-1">Total Amount</p>
            <p className="text-sm font-bold text-on-surface dark:text-slate-100">{formatCurrency(sale.total_amount)}</p>
          </div>
          {sale.notes && (
            <div className="col-span-2">
              <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-1">Notes</p>
              <p className="text-sm text-on-surface-variant">{sale.notes}</p>
            </div>
          )}
        </div>

        {/* Line Items */}
        <div className="px-6 pb-4">
          <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-3">Items ({sale.items.length})</p>
          <div className="rounded-lg overflow-hidden border border-surface-container-low dark:border-slate-700">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low dark:bg-slate-700">
                <tr>
                  <th className="px-4 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Product</th>
                  <th className="px-4 py-2 text-right text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Qty</th>
                  <th className="px-4 py-2 text-right text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Unit Price</th>
                  <th className="px-4 py-2 text-right text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Total</th>
                </tr>
              </thead>
              <tbody>
                {sale.items.map((item) => (
                  <tr key={item.line_id} className="border-t border-surface-container-low dark:border-slate-700">
                    <td className="px-4 py-2 text-on-surface dark:text-slate-100">{item.product_name ?? item.product_id}</td>
                    <td className="px-4 py-2 text-right text-on-surface-variant">{item.quantity}</td>
                    <td className="px-4 py-2 text-right text-on-surface-variant">{formatCurrency(item.unit_price)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-on-surface dark:text-slate-100">{formatCurrency(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-surface-container-low dark:bg-slate-700 border-t border-surface-container-high">
                  <td colSpan={3} className="px-4 py-2 text-right text-xs font-bold uppercase text-on-surface-variant">Grand Total</td>
                  <td className="px-4 py-2 text-right font-black text-on-surface dark:text-slate-100">{formatCurrency(sale.total_amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Status Change */}
        <div className="px-6 pb-6">
          <p className="text-[10px] uppercase tracking-widest text-on-surface-variant mb-3">Change Status</p>
          <div className="flex gap-2">
            {(["pending", "completed", "voided"] as const).map((s) => (
              <button
                key={s}
                disabled={updating || sale.status === s}
                onClick={() => handleStatus(s)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 ${
                  sale.status === s
                    ? "bg-ft-primary text-on-primary"
                    : "bg-surface-container-low dark:bg-slate-700 text-on-surface dark:text-slate-100 hover:bg-surface-container-high"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "rounded-lg border border-ft-outline/30 bg-surface-container-lowest dark:bg-slate-800 px-3 py-2 text-sm text-on-surface dark:text-slate-100 outline-none focus:ring-2 focus:ring-ft-primary/40 transition";

export default function SalesHistoryPage() {
  const router = useRouter();
  const [sales, setSales] = useState<Sale[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const pageSize = 10;

  // Filters
  const [customerInput, setCustomerInput] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customers, setCustomers] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    saleService.getCustomers().then(setCustomers).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const filters: SaleFilters = { page: currentPage, page_size: pageSize };
    if (customerFilter) filters.customer_name = customerFilter;
    if (statusFilter !== "all") filters.status = statusFilter;
    if (dateFrom) filters.date_from = dateFrom;
    if (dateTo) filters.date_to = dateTo + "T23:59:59";
    saleService
      .list(filters)
      .then((res) => {
        setSales(res.items);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPage, customerFilter, statusFilter, dateFrom, dateTo]);

  function applyCustomer(name: string) {
    setCustomerInput(name);
    setCustomerFilter(name);
    setShowSuggestions(false);
    setCurrentPage(1);
  }

  function clearFilters() {
    setCustomerInput("");
    setCustomerFilter("");
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }

  const filteredCustomerSuggestions = customers.filter((c) =>
    c.toLowerCase().includes(customerInput.toLowerCase())
  );

  function exportSalesCSV() {
    const headers = [
      "Sale Date", "Sale Time", "Sale ID", "Reference No",
      "Customer", "Status", "Notes",
      // item columns
      "Item #", "SKU", "Product Name", "Qty", "Unit Price (IDR)", "Line Total (IDR)",
      // totals
      "Sale Total (IDR)",
    ];
    const rows: (string | number | null)[][] = [];
    sales.forEach((s) => {
      const { date, time } = fmtDate(s.sale_date);
      if (s.items.length === 0) {
        rows.push([date, time, s.sale_id, s.reference_no ?? "", s.customer_name ?? "Walk-in", s.status, s.notes ?? "", "", "", "", "", "", "", s.total_amount]);
      } else {
        s.items.forEach((item, idx) => {
          rows.push([
            idx === 0 ? date : "",
            idx === 0 ? time : "",
            idx === 0 ? s.sale_id : "",
            idx === 0 ? (s.reference_no ?? "") : "",
            idx === 0 ? (s.customer_name ?? "Walk-in") : "",
            idx === 0 ? s.status : "",
            idx === 0 ? (s.notes ?? "") : "",
            idx + 1,
            item.product_sku ?? "",
            item.product_name ?? item.product_id,
            item.quantity,
            item.unit_price,
            item.line_total,
            idx === 0 ? s.total_amount : "",
          ]);
        });
      }
    });
    downloadCSV(headers, rows, `sales-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  function printSales() {
    const grandTotal = sales.filter((s) => s.status !== "voided").reduce((sum, s) => sum + s.total_amount, 0);
    const printRows = sales.flatMap((s) => {
      const { date, time } = fmtDate(s.sale_date);
      const parentRow = {
        cells: [
          `${date} ${time}`,
          s.reference_no ?? "-",
          s.customer_name ?? "Walk-in",
          s.status.charAt(0).toUpperCase() + s.status.slice(1),
          String(s.items.length),
          fmtIDR(s.total_amount),
        ],
        aligns: ["left", "left", "left", "left", "right", "right"] as ("left" | "right")[],
      };
      const itemRows = s.items.map((item) => ({
        cells: [
          `${item.product_sku ?? ""} — ${item.product_name ?? item.product_id}`,
          item.product_sku ? `SKU: ${item.product_sku}` : "",
          "",
          "",
          String(item.quantity),
          `${fmtIDR(item.unit_price)} x${item.quantity} = ${fmtIDR(item.line_total)}`,
        ],
        aligns: ["left", "left", "left", "left", "right", "right"] as ("left" | "right")[],
        sub: true,
      }));
      return [parentRow, ...itemRows];
    });

    sharedPrintTable({
      title: `Sales History — Page ${currentPage}`,
      subtitle: `Generated: ${new Date().toLocaleString()} | ${sales.length} sales`,
      headers: [
        { label: "Date / Time" },
        { label: "Reference No" },
        { label: "Customer" },
        { label: "Status" },
        { label: "Items", align: "right" },
        { label: "Total Amount", align: "right" },
      ],
      rows: printRows,
      footerRows: [{ labelColspan: 5, label: "Grand Total (non-voided):", value: fmtIDR(grandTotal) }],
    });
  }

  const totalPages = Math.ceil(total / pageSize);
  const todaySales = sales.filter(
    (s) => s.status !== "voided" && new Date(s.sale_date).toDateString() === new Date().toDateString()
  );
  const todaysTotal = todaySales.reduce((sum, s) => sum + s.total_amount, 0);

  async function handleStatusChange(id: string, status: "pending" | "completed" | "voided") {
    const updated = await saleService.updateStatus(id, status);
    setSales((prev) => prev.map((s) => (s.sale_id === id ? updated : s)));
    if (selectedSale?.sale_id === id) setSelectedSale(updated);
  }

  return (
    <div className="flex-1 p-6 pb-24 space-y-6 dark:bg-slate-900">
      {selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          onClose={() => setSelectedSale(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-on-surface dark:text-slate-100 tracking-tight">
          Sales History
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={exportSalesCSV}
            title="Export CSV"
            className="p-2.5 rounded-xl border border-ft-outline/40 bg-surface-container-low dark:bg-slate-700 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-slate-600 transition"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
          </button>
          <button
            onClick={printSales}
            title="Print"
            className="p-2.5 rounded-xl border border-ft-outline/40 bg-surface-container-low dark:bg-slate-700 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-slate-600 transition"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
          </button>
          <button
            onClick={() => router.push("/sales/add")}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-ft-primary to-ft-primary-container dark:from-slate-600 dark:to-slate-700 px-5 py-2.5 text-sm font-semibold text-on-primary dark:text-white shadow-md transition hover:opacity-90 active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Record Sale
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface-container-low dark:bg-slate-800 p-4 rounded-xl flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1 relative">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Customer</label>
          <input
            type="text"
            value={customerInput}
            onChange={(e) => { setCustomerInput(e.target.value); setShowSuggestions(true); }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Filter by customer..."
            className={inputCls + " w-52"}
          />
          {showSuggestions && filteredCustomerSuggestions.length > 0 && (
            <div className="absolute top-full mt-1 z-10 w-52 bg-surface-container-lowest dark:bg-slate-700 border border-ft-outline/30 dark:border-slate-600 rounded-lg shadow-lg overflow-hidden">
              {filteredCustomerSuggestions.slice(0, 6).map((c) => (
                <button key={c} onMouseDown={() => applyCustomer(c)} className="w-full text-left px-3 py-2 text-sm text-on-surface dark:text-slate-100 hover:bg-surface-container-low dark:hover:bg-slate-600 transition">
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant dark:text-slate-400">Status</label>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className={inputCls}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="voided">Voided</option>
          </select>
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
          <button onClick={() => { setCustomerFilter(customerInput); setCurrentPage(1); }} className="px-4 py-2 rounded-lg bg-ft-primary dark:bg-slate-600 text-on-primary dark:text-white text-sm hover:opacity-90 transition">
            Apply
          </button>
          {(customerFilter || statusFilter !== "all" || dateFrom || dateTo) && (
            <button onClick={clearFilters} className="px-4 py-2 rounded-lg text-sm text-on-surface-variant dark:text-slate-400 hover:text-ft-error dark:hover:text-red-400 transition flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">close</span> Clear
            </button>
          )}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-4 rounded-xl bg-gradient-to-br from-ft-primary to-ft-primary-container p-5 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/2" />
          <p className="text-xs font-medium uppercase tracking-widest text-white/70 mb-1">Total Sales</p>
          <p className="text-3xl font-bold mb-1">{total}</p>
          <p className="text-sm text-white/80">Transactions</p>
        </div>
        <div className="col-span-4 rounded-xl bg-surface-container-lowest dark:bg-slate-800 border-l-4 border-ft-primary p-5">
          <p className="text-xs font-medium uppercase tracking-widest text-on-surface-variant mb-1">Today&apos;s Sales</p>
          <p className="text-2xl font-bold text-on-surface dark:text-slate-100 mt-2">{formatCurrency(todaysTotal)}</p>
          <p className="text-xs text-on-surface-variant mt-1">{todaySales.length} transactions today</p>
        </div>
        <div className="col-span-4 rounded-xl bg-surface-container dark:bg-slate-800 p-5">
          <p className="text-xs font-medium uppercase tracking-widest text-on-surface-variant mb-1">Page Revenue</p>
          <p className="text-2xl font-bold text-on-surface dark:text-slate-100 mt-2">
            {formatCurrency(sales.reduce((sum, s) => sum + (s.status === "voided" ? 0 : s.total_amount), 0))}
          </p>
          <p className="text-xs text-on-surface-variant mt-1">From loaded records</p>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-surface-container-low dark:bg-slate-800 rounded-xl p-4">
        <table className="w-full border-separate border-spacing-y-1 text-sm">
          <thead>
            <tr>
              {["Date/Time", "Reference", "Customer", "Items", "Total Amount", "Status", "Actions"].map((h) => (
                <th key={h} className="px-4 py-2 text-left font-bold text-[10px] uppercase tracking-widest text-on-surface-variant">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-on-surface-variant">Loading sales...</td></tr>
            ) : sales.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-on-surface-variant">No sales found</td></tr>
            ) : (
              sales.map((sale) => {
                const { date, time } = formatDate(sale.sale_date);
                return (
                  <tr key={sale.sale_id} className="relative bg-surface-container-lowest dark:bg-slate-700/50 rounded-xl group">
                    <td className="relative px-4 py-3 rounded-l-xl">
                      <div className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full ${
                        sale.status === "voided" ? "bg-ft-error" : sale.status === "pending" ? "bg-ft-tertiary" : "bg-green-500"
                      }`} />
                      <div className="pl-2">
                        <p className="font-medium text-on-surface dark:text-slate-100">{date}</p>
                        <p className="text-xs text-on-surface-variant">{time}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-ft-primary font-medium text-xs">{sale.reference_no ?? "-"}</span>
                    </td>
                    <td className="px-4 py-3 text-on-surface dark:text-slate-100">{sale.customer_name ?? "Walk-in"}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{sale.items.length} items</td>
                    <td className="px-4 py-3 font-bold text-on-surface dark:text-slate-100">{formatCurrency(sale.total_amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={sale.status} /></td>
                    <td className="px-4 py-3 rounded-r-xl">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedSale(sale)}
                          className="text-xs font-medium text-ft-primary hover:underline"
                        >
                          View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-on-surface-variant">
            Showing <span className="font-medium text-on-surface dark:text-slate-100">{(currentPage - 1) * pageSize + 1}</span> to{" "}
            <span className="font-medium text-on-surface dark:text-slate-100">{Math.min(currentPage * pageSize, total)}</span> of{" "}
            <span className="font-medium text-on-surface dark:text-slate-100">{total}</span> entries
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`h-8 w-8 rounded-lg flex items-center justify-center text-sm font-medium transition-colors ${
                  currentPage === page ? "bg-ft-primary text-white" : "text-on-surface-variant hover:bg-surface-container-high dark:hover:bg-slate-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
