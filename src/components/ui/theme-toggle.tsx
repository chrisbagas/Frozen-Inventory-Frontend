"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    if (stored === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  return (
    <button
      onClick={toggle}
      className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="material-symbols-outlined">{dark ? "light_mode" : "dark_mode"}</span>
    </button>
  );
}
