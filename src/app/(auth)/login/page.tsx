"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      router.push("/dashboard");
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-surface-container-lowest rounded-xl p-10 shadow-[0_10px_40px_rgba(16,27,48,0.06)]">
        <div className="flex items-center space-x-3 mb-10">
          <div className="w-12 h-12 rounded bg-ft-primary-container flex items-center justify-center">
            <span
              className="material-symbols-outlined text-primary-fixed text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              ac_unit
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-black text-ft-primary tracking-tight">
              FrostTrack
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
              Industrial Observatory
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-sm px-4 py-3 focus:ring-2 focus:ring-ft-primary/20 focus:bg-surface-container-highest transition-all text-on-surface font-medium"
              placeholder="staff@company.com"
              required
              suppressHydrationWarning
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-sm px-4 py-3 focus:ring-2 focus:ring-ft-primary/20 focus:bg-surface-container-highest transition-all text-on-surface font-medium"
              placeholder="••••••••"
              required
              suppressHydrationWarning
            />
          </div>

          {error && (
            <p className="text-ft-error text-sm font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-6 py-3 bg-gradient-to-br from-ft-primary to-ft-primary-container text-on-primary font-bold rounded-sm shadow-lg shadow-ft-primary/10 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
