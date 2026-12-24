import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";

interface TimelineEntry {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  notes: string | null;
  createdAt: string | Date;
  changedBy?: { name: string; role: string } | null;
}

export function ComplaintTimeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-slate-200 pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-red-600 shadow-xs" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">
              {STATUS_LABELS[entry.newStatus] ?? entry.newStatus.replaceAll("_", " ")}
            </p>
            <span className="text-xs text-slate-500">{formatDateTime(entry.createdAt)}</span>
          </div>
          {entry.notes && <p className="mt-1 text-sm text-slate-600">{entry.notes}</p>}
          {entry.changedBy && (
            <p className="mt-0.5 text-xs text-slate-400">
              By {entry.changedBy.name} ({entry.changedBy.role.toLowerCase()})
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
