"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, XCircle, UserPlus, Loader2, ShieldCheck } from "lucide-react";
import { SEVERITIES } from "@/lib/constants";

interface TeamOption {
  id: string;
  name: string;
  specialty: string;
  members: Array<{ id: string; name: string }>;
}

export function MunicipalActions({
  complaintId,
  currentStatus,
  currentSeverity,
  currentPriorityScore,
  teams,
}: {
  complaintId: string;
  currentStatus: string;
  currentSeverity: string;
  currentPriorityScore: number;
  teams: TeamOption[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [severity, setSeverity] = useState(currentSeverity);
  const [priorityScore, setPriorityScore] = useState(currentPriorityScore);
  const [priorityReason, setPriorityReason] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [workerId, setWorkerId] = useState("");
  const [instructions, setInstructions] = useState("");

  const selectedTeam = teams.find((t) => t.id === teamId);

  async function patchComplaint(payload: Record<string, unknown>, message: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/complaints/${complaintId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      toast.success(message);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setLoading(false);
    }
  }

  async function assignTeam() {
    if (!teamId) return toast.error("Select a maintenance team.");
    setLoading(true);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          complaintId,
          teamId,
          workerId: workerId || null,
          instructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assignment failed.");
      toast.success("Maintenance team assigned.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assignment failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Review Decision */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">Officer Decision</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Current status: <strong>{currentStatus.replaceAll("_", " ")}</strong>
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            disabled={loading}
            onClick={() =>
              patchComplaint(
                { status: "APPROVED", notes: "Complaint approved for dispatch." },
                "Complaint approved."
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </button>

          {currentStatus === "REPAIR_SUBMITTED" || currentStatus === "VERIFICATION" ? (
            <button
              disabled={loading}
              onClick={() =>
                patchComplaint(
                  { status: "RESOLVED", notes: "Repair evidence verified and resolved." },
                  "Repair verified & resolved!"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verify & Resolve
            </button>
          ) : null}

          {currentStatus === "RESOLVED" && (
            <button
              disabled={loading}
              onClick={() =>
                patchComplaint(
                  { status: "IN_PROGRESS", notes: "Complaint reopened by municipal officer." },
                  "Complaint reopened."
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Reopen
            </button>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <input
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Reason if rejecting..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-red-500 focus:outline-none"
          />
          <button
            disabled={loading}
            onClick={() =>
              patchComplaint(
                {
                  status: "REJECTED",
                  rejectionReason: rejectionReason || "Insufficient evidence / duplicate.",
                },
                "Complaint rejected."
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject
          </button>
        </div>
      </div>

      {/* Priority Override */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">Severity & Priority</h3>
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Score (0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={priorityScore}
                onChange={(e) => setPriorityScore(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
          <input
            value={priorityReason}
            onChange={(e) => setPriorityReason(e.target.value)}
            placeholder="Reason for priority adjustment..."
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <button
            disabled={loading}
            onClick={() =>
              patchComplaint(
                { severity, priorityScore, priorityReason },
                "Severity & priority updated."
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Save Priority
          </button>
        </div>
      </div>

      {/* Assign Maintenance Team */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">Assign Maintenance Team</h3>
        <div className="mt-3 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Team</label>
            <select
              value={teamId}
              onChange={(e) => {
                setTeamId(e.target.value);
                setWorkerId("");
              }}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Specific Worker (optional)
            </label>
            <select
              value={workerId}
              onChange={(e) => setWorkerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              <option value="">Any team member</option>
              {(selectedTeam?.members ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Dispatch instructions for the team..."
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <button
            disabled={loading}
            onClick={assignTeam}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <UserPlus className="h-3.5 w-3.5" />
            )}
            Assign Team
          </button>
        </div>
      </div>
    </div>
  );
}
