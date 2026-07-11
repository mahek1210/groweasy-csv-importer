"use client";

import type { RawCsvRow } from "@/lib/types";

interface PreviewTableProps {
  headers: string[];
  rows: RawCsvRow[];
  maxHeightClass?: string;
}

export default function PreviewTable({ headers, rows, maxHeightClass = "max-h-96" }: PreviewTableProps) {
  return (
    <div
      className={`overflow-auto rounded-xl border ${maxHeightClass}`}
      style={{ borderColor: "var(--border)" }}
    >
      <table className="min-w-full text-sm border-collapse">
        <thead className="sticky-header">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="text-left px-4 py-2.5 font-medium whitespace-nowrap border-b font-mono-data text-xs uppercase tracking-wide"
                style={{ color: "var(--ink-muted)", borderColor: "var(--border)" }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              className="transition-colors"
              style={{ background: i % 2 === 0 ? "var(--surface)" : "var(--surface-hover)" }}
            >
              {headers.map((h) => (
                <td
                  key={h}
                  className="px-4 py-2 whitespace-nowrap border-b"
                  style={{ borderColor: "var(--border)", color: "var(--ink)" }}
                >
                  {row[h] ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
