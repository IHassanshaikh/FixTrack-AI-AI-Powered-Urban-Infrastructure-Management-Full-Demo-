"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Layers, MapPin, Loader2 } from "lucide-react";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { ComplaintTimeline } from "@/components/complaints/complaint-timeline";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

interface ClusterSummary {
  clusterKey: string;
  category: string;
  area: string;
  count: number;
  highestSeverity: string;
  primaryStatus: string;
  reports: Array<{
    id: string;
    trackingNumber: string;
    title: string;
    status: string;
    severity: string;
    priorityScore: number;
    address: string;
    createdAt: string;
  }>;
}

interface LookupResult {
  complaint: {
    id: string;
    trackingNumber: string;
    title: string;
    description: string;
    category: string;
    severity: string;
    priorityScore: number;
    status: string;
    address: string;
    area: string | null;
    createdAt: string;
    history: Array<{
      id: string;
      previousStatus: string | null;
      newStatus: string;
      notes: string | null;
      createdAt: string;
      changedBy?: { name: string; role: string } | null;
    }>;
    assignments: Array<{ team: { name: string } }>;
  } | null;
  nearby: Array<{
    id: string;
    trackingNumber: string;
    title: string;
    status: string;
    severity: string;
    address: string;
    distanceMeters: number;
  }>;
}

export function TrackClient({ initialClusters }: { initialClusters: ClusterSummary[] }) {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQ);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);

  async function runLookup(target: string) {
    const q = target.trim();
    if (!q) {
      setResult(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as LookupResult;
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQ) runLookup(initialQ);
  }, [initialQ]);

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLookup(query);
        }}
        className="flex flex-col gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-xs sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#5C616B]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter tracking number (e.g. FT-2026-0001) or street/area..."
            className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] py-2.5 pl-10 pr-3 text-sm focus:border-[#C81E1E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C81E1E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9B1C1C]"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Track Status
        </button>
      </form>

      {/* Lookup Result */}
      {result && (
        <div className="space-y-5">
          {!result.complaint ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center text-sm text-[#5C616B]">
              No public complaint matched <strong>{query}</strong>. Check the tracking ID or browse
              the grouped neighborhood clusters below.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-5 lg:col-span-2">
                <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#C81E1E]">
                      {result.complaint.trackingNumber}
                    </span>
                    <div className="flex items-center gap-2">
                      <PriorityPill score={result.complaint.priorityScore} />
                      <SeverityBadge severity={result.complaint.severity} />
                      <StatusBadge status={result.complaint.status} />
                    </div>
                  </div>
                  <h2 className="mt-3 text-xl font-bold text-[#16191D]">
                    {result.complaint.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#4B505A]">{result.complaint.description}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5C616B]">
                    <MapPin className="h-3.5 w-3.5 text-[#C81E1E]" />
                    {result.complaint.address} •{" "}
                    {CATEGORY_LABELS[result.complaint.category as keyof typeof CATEGORY_LABELS] ??
                      result.complaint.category}
                  </p>
                  {result.complaint.assignments[0] && (
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      Assigned Crew: {result.complaint.assignments[0].team.name}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                  <h3 className="mb-4 text-sm font-bold text-[#16191D]">Live Status Timeline</h3>
                  <ComplaintTimeline entries={result.complaint.history} />
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#16191D]">
                  <Layers className="h-4 w-4 text-[#C81E1E]" />
                  Same-Radius Cluster ({result.nearby.length + 1})
                </div>
                <p className="mt-1 text-xs text-[#5C616B]">
                  Other reports in the same category within 300m.
                </p>
                {result.nearby.length === 0 ? (
                  <p className="mt-4 text-xs text-[#5C616B]">
                    No other nearby reports found in this radius yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {result.nearby.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setQuery(n.trackingNumber);
                          runLookup(n.trackingNumber);
                        }}
                        className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] p-3 text-left transition hover:border-[#C81E1E]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#C81E1E]">
                            {n.trackingNumber}
                          </span>
                          <span className="text-[10px] text-[#5C616B]">{n.distanceMeters}m away</span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#16191D]">{n.title}</p>
                        <div className="mt-1.5">
                          <StatusBadge status={n.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* All Radius Clusters */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-[#16191D]">
          Grouped Neighborhood Clusters (Same Address / Radius)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {initialClusters.map((cluster) => (
            <div
              key={cluster.clusterKey}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-[#C81E1E]">
                    <Layers className="h-3 w-3" />
                    {cluster.count} report{cluster.count === 1 ? "" : "s"} in radius
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#16191D]">
                    {CATEGORY_LABELS[cluster.category as keyof typeof CATEGORY_LABELS] ??
                      cluster.category}
                  </h3>
                  <p className="text-xs text-[#5C616B]">{cluster.area}</p>
                </div>
                <StatusBadge status={cluster.primaryStatus} />
              </div>

              <div className="mt-4 space-y-2 border-t border-[#F1EFEA] pt-3">
                {cluster.reports.slice(0, 3).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setQuery(r.trackingNumber);
                      runLookup(r.trackingNumber);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#FAF9F7] px-3 py-2 text-left text-xs hover:bg-red-50"
                  >
                    <span className="truncate font-medium text-[#16191D]">
                      <span className="mr-2 font-mono font-bold text-[#C81E1E]">
                        {r.trackingNumber}
                      </span>
                      {r.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-[#5C616B]">
                      {formatDate(r.createdAt)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
