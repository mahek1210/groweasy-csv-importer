"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { SkippedRow } from "@/lib/types";

export default function SkippedList({ skipped }: { skipped: SkippedRow[] }) {
  const [open, setOpen] = useState(false);
  if (skipped.length === 0) return null;

  return (
    <div className="rounded-xl border" style={{ borderColor: "var(--border)" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium hover:cursor-pointer"
        style={{ color: "var(--ink)" }}
      >
        <span>
          {skipped.length} record{skipped.length === 1 ? "" : "s"} skipped — see reasons below
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && (
        <div className="max-h-64 overflow-auto border-t" style={{ borderColor: "var(--border)" }}>
          <table className="min-w-full text-sm">
            <tbody>
              {skipped.map((s, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? "var(--surface)" : "var(--surface-hover)" }}>
                  <td className="px-4 py-2 font-mono-data text-xs" style={{ color: "var(--ink-muted)" }}>
                    row {s.row_index}
                  </td>
                  <td className="px-4 py-2" style={{ color: "var(--ink)" }}>
                    {s.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
