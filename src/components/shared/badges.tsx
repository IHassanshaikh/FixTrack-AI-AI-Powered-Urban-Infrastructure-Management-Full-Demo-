import { cn } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABELS, SEVERITY_COLORS } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_COLORS[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
      )}
    >
      {STATUS_LABELS[status] ?? status.replaceAll("_", " ")}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide whitespace-nowrap",
        SEVERITY_COLORS[severity] ?? "bg-slate-100 text-slate-700 border-slate-200"
      )}
    >
      {severity}
    </span>
  );
}

export function PriorityPill({ score }: { score: number }) {
  const tone =
    score >= 80
      ? "bg-red-600 text-white"
      : score >= 60
        ? "bg-orange-500 text-white"
        : score >= 35
          ? "bg-amber-100 text-amber-800"
          : "bg-slate-100 text-slate-700";

  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold", tone)}>
      {score}/100
    </span>
  );
}
