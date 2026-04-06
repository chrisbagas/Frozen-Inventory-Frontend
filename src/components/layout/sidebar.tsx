"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authService } from "@/services";

const navItems = [
  { label: "Dashboard", icon: "dashboard", href: "/dashboard" },
  { label: "Products", icon: "inventory_2", href: "/products" },
  { label: "Sales", icon: "payments", href: "/sales" },
  { label: "Purchases", icon: "shopping_cart", href: "/purchases" },
  { label: "Stock Movements", icon: "swap_horiz", href: "/stock-movements" },
  { label: "Settings", icon: "settings", href: "/settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    try {
      await authService.logout();
    } catch {
      // ignore API errors, still redirect
    }
    router.push("/login");
  }

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 overflow-y-auto bg-slate-100 dark:bg-slate-800 flex flex-col p-4 space-y-2 z-50 border-r border-transparent dark:border-slate-700">
      <div className="mb-8 px-2 flex items-center space-x-3">
        <div className="w-10 h-10 rounded bg-ft-primary-container flex items-center justify-center">
          <span
            className="material-symbols-outlined text-primary-fixed"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            ac_unit
          </span>
        </div>
        <div>
          <h1 className="text-lg font-black text-slate-900 dark:text-slate-100 leading-tight">
            FrostTrack
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-on-surface-variant dark:text-slate-400 font-bold">
            Industrial Observatory
          </p>
        </div>
      </div>

      <nav className="flex-grow space-y-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                isActive
                  ? "flex items-center space-x-3 px-3 py-2.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg shadow-sm font-bold transition-all duration-200"
                  : "flex items-center space-x-3 px-3 py-2.5 text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 hover:translate-x-1 transition-all duration-200 rounded-lg"
              }
            >
              <span className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-1">
        <Link
          href="#"
          className="flex items-center space-x-3 px-3 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">contact_support</span>
          <span className="text-sm font-medium">Support</span>
        </Link>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center space-x-3 px-3 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span className="text-sm font-medium">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
