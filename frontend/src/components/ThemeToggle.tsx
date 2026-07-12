"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  // The app always opens light (no theme is restored on load), so starting at
  // false matches both the server-rendered markup and the real DOM. Dark mode
  // lasts for the session only — reloading returns to light.
  const [isDark, setIsDark] = useState(false);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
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
