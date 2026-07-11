interface StatCardProps {
  label: string;
  value: number | string;
  tone?: "default" | "success" | "danger";
}

export default function StatCard({ label, value, tone = "default" }: StatCardProps) {
  const toneColor =
    tone === "success" ? "var(--success)" : tone === "danger" ? "var(--danger)" : "var(--primary)";

  return (
    <div
      className="rounded-xl border px-5 py-4 flex-1 min-w-[140px]"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      <p className="text-xs uppercase tracking-wide font-mono-data" style={{ color: "var(--ink-muted)" }}>
        {label}
      </p>
      <p className="font-display text-3xl font-semibold mt-1" style={{ color: toneColor }}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
    </div>
  );
}
