"use client";

import { CRM_FIELDS, type CrmRecord } from "@/lib/types";

const STATUS_STYLES: Record<string, { bg: string; fg: string }> = {
  GOOD_LEAD_FOLLOW_UP: { bg: "var(--success-bg)", fg: "var(--success)" },
  SALE_DONE: { bg: "var(--success-bg)", fg: "var(--success)" },
  BAD_LEAD: { bg: "var(--danger-bg)", fg: "var(--danger)" },
  DID_NOT_CONNECT: { bg: "var(--surface-hover)", fg: "var(--ink-muted)" },
};

function StatusBadge({ status }: { status: string }) {
  if (!status) return <span style={{ color: "var(--ink-muted)" }}>—</span>;
  const style = STATUS_STYLES[status] ?? { bg: "var(--surface-hover)", fg: "var(--ink)" };
  return (
    <span
      className="inline-block px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap font-mono-data"
      style={{ background: style.bg, color: style.fg }}
    >
      {status}
    </span>
  );
}

export default function ResultsTable({ records }: { records: CrmRecord[] }) {
  return (
    <div className="overflow-auto rounded-xl border max-h-[32rem]" style={{ borderColor: "var(--border)" }}>
      <table className="min-w-full text-sm border-collapse">
        <thead className="sticky-header">
          <tr>
            {CRM_FIELDS.map((field) => (
              <th
                key={field}
                className="text-left px-4 py-2.5 font-medium whitespace-nowrap border-b font-mono-data text-xs uppercase tracking-wide"
                style={{ color: "var(--ink-muted)", borderColor: "var(--border)" }}
              >
                {field}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((rec, i) => (
            <tr
              key={i}
              style={{ background: i % 2 === 0 ? "var(--surface)" : "var(--surface-hover)" }}
            >
              {CRM_FIELDS.map((field) => (
                <td
                  key={field}
                  className="px-4 py-2 whitespace-nowrap border-b"
                  style={{ borderColor: "var(--border)", color: "var(--ink)" }}
                >
                  {field === "crm_status" ? (
                    <StatusBadge status={rec[field]} />
                  ) : rec[field] ? (
                    rec[field]
                  ) : (
                    <span style={{ color: "var(--ink-muted)" }}>—</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
