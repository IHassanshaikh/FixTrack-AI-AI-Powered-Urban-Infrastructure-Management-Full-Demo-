"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CATEGORY_LABELS, DEFAULT_MAP_CENTER, STATUS_LABELS } from "@/lib/constants";
import type L from "leaflet";

export interface MapComplaintPoint {
  id: string;
  trackingNumber: string;
  title: string;
  category: string;
  severity: string;
  priorityScore: number;
  status: string;
  latitude: number;
  longitude: number;
  address: string;
}

const SEVERITY_HEX: Record<string, string> = {
  CRITICAL: "#DC2626",
  HIGH: "#EA580C",
  MEDIUM: "#F59E0B",
  LOW: "#64748B",
};

export function ComplaintMap({
  complaints,
  detailBasePath,
  height = "520px",
}: {
  complaints: MapComplaintPoint[];
  detailBasePath: string;
  height?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const center: [number, number] =
        complaints.length > 0
          ? [complaints[0].latitude, complaints[0].longitude]
          : DEFAULT_MAP_CENTER;

      const map = leaflet.map(containerRef.current).setView(center, 13);
      mapRef.current = map;

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
        })
        .addTo(map);

      const bounds: [number, number][] = [];

      for (const c of complaints) {
        bounds.push([c.latitude, c.longitude]);
        const color = SEVERITY_HEX[c.severity] ?? "#DC2626";
        const marker = leaflet
          .circleMarker([c.latitude, c.longitude], {
            radius: c.severity === "CRITICAL" ? 11 : 9,
            fillColor: color,
            color: "#ffffff",
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9,
          })
          .addTo(map);

        const catLabel =
          CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category;
        const stLabel = STATUS_LABELS[c.status] ?? c.status;

        marker.bindPopup(
          `<div style="min-width:200px;font-family:inherit;">
            <div style="font-size:11px;font-weight:700;color:${color};margin-bottom:2px;">${c.trackingNumber} • ${c.severity}</div>
            <div style="font-size:13px;font-weight:600;color:#0f172a;margin-bottom:4px;">${c.title}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:4px;">${catLabel} • ${stLabel}</div>
            <div style="font-size:11px;color:#64748b;margin-bottom:8px;">${c.address}</div>
            <a href="${detailBasePath}/${c.id}" style="font-size:12px;font-weight:600;color:#DC2626;text-decoration:none;">View details →</a>
          </div>`
        );
      }

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [complaints, detailBasePath]);

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          {Object.entries(SEVERITY_HEX).map(([sev, hex]) => (
            <span key={sev} className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hex }}
              />
              {sev}
            </span>
          ))}
        </div>
        {complaints.length > 0 && (
          <Link href={detailBasePath} className="font-medium text-red-600 hover:underline">
            Showing {complaints.length} location{complaints.length === 1 ? "" : "s"}
          </Link>
        )}
      </div>
    </div>
  );
}
