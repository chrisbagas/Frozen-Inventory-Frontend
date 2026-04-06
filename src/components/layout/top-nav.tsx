"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function TopNav() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const [search, setSearch] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/products?search=${encodeURIComponent(search.trim())}`);
    }
  }

  return (
    <header className="bg-slate-50/80 dark:bg-slate-800/80 backdrop-blur-md sticky top-0 z-40 shadow-sm h-16 w-full flex justify-between items-center px-8">
      <div className="flex items-center space-x-6 flex-1">
        <form onSubmit={handleSearch} className="relative w-full max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            className="w-full bg-surface-container-low dark:bg-slate-700 dark:text-slate-100 border-none rounded-sm pl-10 pr-4 py-2 text-sm focus:ring-0 focus:bg-surface-container-highest dark:focus:bg-slate-600 transition-all duration-200 placeholder:text-on-surface-variant/50"
            placeholder="Search products..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>
      <div className="flex items-center space-x-4">
        <ThemeToggle />
        <button className="p-2 text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 rounded-lg transition-colors active:scale-95 duration-150">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <div className="h-6 w-[1px] bg-outline-variant/30 mx-2" />
        <div className="flex items-center space-x-3 group cursor-pointer">
          <div className="text-right">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-none">
              {user?.name ?? "Admin User"}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
              {user?.role ?? "admin"}
            </p>
          </div>
          <span className="material-symbols-outlined text-ft-primary text-3xl">
            account_circle
          </span>
        </div>
      </div>
    </header>
  );
}
