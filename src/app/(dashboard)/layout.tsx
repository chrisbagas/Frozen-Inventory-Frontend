"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { useInactivityLogout } from "@/hooks/use-inactivity-logout";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useInactivityLogout();

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar />
      <main className="ml-64 flex-1 min-h-screen flex flex-col">
        <TopNav />
        {children}
      </main>
    </div>
  );
}
