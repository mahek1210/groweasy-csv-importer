"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  // Start in sync with the server-rendered markup (always "light") to avoid a
  // hydration mismatch, then correct from the actual DOM class right after mount
  // (the beforeInteractive theme-init script may have already applied "dark").
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("groweasy-theme", next ? "dark" : "light");
    } catch {
      // localStorage unavailable (e.g. privacy mode) — theme just won't persist
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors hover:cursor-pointer"
      style={{ borderColor: "var(--border)", color: "var(--ink)" }}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
