"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, Play, Send } from "lucide-react";

export function TaskActions({
  assignmentId,
  currentStatus,
}: {
  assignmentId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadedEvidence, setUploadedEvidence] = useState<
    Array<{ imagePath: string; evidenceType: "AFTER" | "BEFORE" | "PROGRESS"; notes?: string }>
  >([]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "repairs");
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setUploadedEvidence((prev) => [
        ...prev,
        { imagePath: data.imagePath, evidenceType: "AFTER", notes: notes || undefined },
      ]);
      toast.success("Repair photo uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function updateStatus(status: "IN_PROGRESS" | "REPAIR_SUBMITTED") {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: notes || undefined,
          evidence: uploadedEvidence,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      toast.success(
        status === "REPAIR_SUBMITTED"
          ? "Repair submitted for municipal verification."
          : "Task marked In Progress."
      );
      setUploadedEvidence([]);
      setNotes("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Field Progress & Repair Evidence</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Workers cannot mark complaints resolved directly. Municipal officers verify submitted evidence.
        </p>
      </div>

      {currentStatus !== "VERIFIED" && (
        <>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add repair notes, materials used, or observations..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
          />

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-semibold text-slate-700 hover:border-red-400 hover:bg-red-50/40">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-red-600" />
            ) : (
              <Camera className="h-4 w-4 text-red-600" />
            )}
            {uploading ? "Uploading..." : "Upload after-repair photograph"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleUpload}
            />
          </label>

          {uploadedEvidence.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {uploadedEvidence.map((ev, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={ev.imagePath}
                  alt="Uploaded repair evidence"
                  className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                />
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {currentStatus === "ASSIGNED" && (
              <button
                disabled={submitting}
                onClick={() => updateStatus("IN_PROGRESS")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100"
              >
                <Play className="h-3.5 w-3.5" />
                Start Repair
              </button>
            )}
            <button
              disabled={submitting}
              onClick={() => updateStatus("REPAIR_SUBMITTED")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Submit for Verification
            </button>
          </div>
        </>
      )}

      {currentStatus === "VERIFIED" && (
        <p className="rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
          This repair has been verified and closed by a municipal officer.
        </p>
      )}
    </div>
  );
}
