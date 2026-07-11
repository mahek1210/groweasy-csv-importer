import { ArrowRight } from "lucide-react";

const EXAMPLES: [string, string][] = [
  ["full_name", "name"],
  ["Phone Number", "mobile_without_country_code"],
  ["Lead Stage", "crm_status"],
  ["email_1", "email"],
];

function Chip({ children, tone }: { children: string; tone: "source" | "target" }) {
  return (
    <span
      className="px-2.5 py-1 rounded-md text-xs font-mono-data whitespace-nowrap"
      style={{
        background: tone === "source" ? "var(--surface-hover)" : "var(--primary)",
        color: tone === "source" ? "var(--ink-muted)" : "#fff",
      }}
    >
      {children}
    </span>
  );
}

export default function MappingMotif() {
  return (
    <div className="flex flex-wrap items-center gap-2.5" aria-hidden="true">
      {EXAMPLES.map(([source, target], i) => (
        <span key={i} className="flex items-center gap-1.5 animate-fade-in-up" style={{ animationDelay: `${i * 90}ms` }}>
          <Chip tone="source">{source}</Chip>
          <ArrowRight size={12} style={{ color: "var(--ink-muted)" }} />
          <Chip tone="target">{target}</Chip>
        </span>
      ))}
    </div>
  );
}
