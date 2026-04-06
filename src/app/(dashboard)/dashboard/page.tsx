"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { stockService } from "@/services";
import type { DashboardSummary } from "@/types";

const sourceTypeConfig: Record<string, { color: string; icon: string }> = {
  purchase: { color: "bg-ft-primary", icon: "input" },
  sale: { color: "bg-tertiary-container", icon: "output" },
  manual_adjustment: { color: "bg-secondary-container", icon: "swap_horiz" },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now.getTime() - past.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    stockService
      .getDashboardSummary()
      .then(setData)
      .catch(() => setError("Failed to load dashboard data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-on-surface-variant">Loading dashboard...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-ft-error">{error || "No data available"}</p>
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Total Products",
      value: String(data.total_products),
      icon: "inventory_2",
      accent: "bg-ft-primary",
      iconColor: "text-ft-primary",
    },
    {
      label: "Low Stock",
      value: String(data.low_stock_count),
      badge: data.low_stock_count > 0 ? "CRITICAL" : undefined,
      icon: "warning",
      accent: "bg-tertiary-container",
      iconColor: "text-on-tertiary-container",
    },
    {
      label: "Today's Sales",
      value: formatCurrency(data.todays_sales_total),
      icon: "point_of_sale",
      accent: "bg-secondary-container",
      iconColor: "text-on-secondary-container",
    },
    {
      label: "Today's Purchases",
      value: formatCurrency(data.todays_purchases_total),
      icon: "local_shipping",
      accent: "bg-outline-variant",
      iconColor: "text-on-surface-variant",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 dark:bg-slate-900">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">
            Warehouse Dashboard
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Real-time overview of your frozen inventory operations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button className="inline-flex items-center gap-2 rounded-xl border border-ft-outline/40 bg-surface-container-low px-5 py-2.5 text-sm font-semibold text-on-surface transition hover:bg-surface-container-high">
            <span className="material-symbols-outlined text-[18px]">
              download
            </span>
            Export Report
          </button>

          <button
            onClick={() => router.push("/purchases/add")}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ft-primary to-ft-tertiary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-md transition hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Shipment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="group relative overflow-hidden rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-5 shadow-[0_10px_40px_rgba(16,27,48,0.06)] transition hover:shadow-lg"
          >
            <div
              className={`absolute left-0 top-0 h-full w-1 ${card.accent}`}
            />
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
                  {card.label}
                </p>
                <p className="text-4xl font-bold text-on-surface">
                  {card.value}
                </p>
                {card.badge && (
                  <span className="inline-block rounded-full bg-error-container px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-error-container">
                    {card.badge}
                  </span>
                )}
              </div>
              <span
                className={`material-symbols-outlined text-4xl opacity-20 transition-opacity group-hover:opacity-60 ${card.iconColor}`}
              >
                {card.icon}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Activity Feed */}
        <div className="xl:col-span-7 rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-6 shadow-[0_10px_40px_rgba(16,27,48,0.06)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-on-surface">
              Recent Activity
            </h2>
            <button className="text-xs font-medium text-ft-primary hover:underline">
              View all
            </button>
          </div>

          {data.recent_activity.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No recent activity</p>
          ) : (
            <ul className="space-y-4">
              {data.recent_activity.map((item) => {
                const config = sourceTypeConfig[item.source_type] ?? {
                  color: "bg-outline-variant",
                  icon: "info",
                };
                const direction = item.quantity_change > 0 ? "Received" : "Shipped";
                const qty = Math.abs(item.quantity_change);
                return (
                  <li key={item.id} className="flex items-start gap-4">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${config.color}`}
                    >
                      <span className="material-symbols-outlined text-[18px] text-on-primary">
                        {config.icon}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-on-surface leading-snug">
                        {direction} {qty} units of {item.product_name ?? "Unknown product"}
                        {item.reason ? ` — ${item.reason}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-on-surface-variant">
                        {timeAgo(item.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Expiring Soon */}
          <div className="rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-6 shadow-[0_10px_40px_rgba(16,27,48,0.06)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-on-surface">
                Expiring Soon
              </h2>
              <span className="material-symbols-outlined text-xl text-ft-error">
                schedule
              </span>
            </div>

            {data.expiring_soon.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No products expiring soon</p>
            ) : (
              <ul className="space-y-3">
                {data.expiring_soon.map((product) => {
                  const days = product.expiry_date ? daysUntil(product.expiry_date) : 0;
                  const borderColor =
                    days <= 3
                      ? "border-ft-error"
                      : days <= 7
                        ? "border-tertiary-container"
                        : "border-ft-secondary";
                  const badgeBg =
                    days <= 3
                      ? "bg-error-container text-on-error-container"
                      : days <= 7
                        ? "bg-tertiary-container text-on-tertiary-container"
                        : "bg-secondary-container text-on-secondary-container";
                  return (
                    <li
                      key={product.product_id}
                      className={`rounded-xl border-l-4 ${borderColor} bg-surface-container-low p-4`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-on-surface">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-xs text-on-surface-variant">
                            {product.sku}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeBg}`}
                        >
                          {days}d left
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Low Stock Alerts */}
          <div className="rounded-2xl bg-surface-container-lowest dark:bg-slate-800 p-6 shadow-[0_10px_40px_rgba(16,27,48,0.06)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-on-surface">
                Low Stock Alerts
              </h2>
              <span className="material-symbols-outlined text-xl text-ft-error">
                trending_down
              </span>
            </div>

            {data.low_stock_items.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No low stock alerts</p>
            ) : (
              <ul className="space-y-4">
                {data.low_stock_items.map((item) => {
                    const pct = item.min_stock_level > 0
                      ? Math.min(100, Math.round((item.stock_quantity / item.min_stock_level) * 100))
                      : 0;
                    return (
                      <li key={item.product_id}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="font-medium text-on-surface">
                            {item.name}
                          </span>
                          <span className="text-xs text-on-surface-variant">
                            {item.stock_quantity} / {item.min_stock_level} {item.unit}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                          <div
                            className="h-full rounded-full bg-ft-error transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="rounded-2xl bg-ft-primary-container px-6 py-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs text-on-primary-fixed-variant">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse" />
            <span>System Online</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px]">
              thermostat
            </span>
            <span>Cold Chain: -18 °C nominal</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px]">
              sync
            </span>
            <span>Last sync: just now</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px]">
              update
            </span>
            <span>FrostTrack v1.0.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
