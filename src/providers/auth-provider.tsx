"use client";

import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const fetchUser = useAuth((s) => s.fetchUser);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return <>{children}</>;
}
