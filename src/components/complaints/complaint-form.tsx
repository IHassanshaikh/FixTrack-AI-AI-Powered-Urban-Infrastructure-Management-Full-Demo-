"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Camera,
  Sparkles,
  MapPin,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Globe,
} from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CATEGORY_TARGETS,
  DEFAULT_MAP_CENTER,
  LOCATION_IMPACTS,
  SEVERITIES,
  type ComplaintCategory,
  type LocationImpact,
  type SeverityLevel,
} from "@/lib/constants";
import { LocationPicker } from "@/components/maps/location-picker";
import { SeverityBadge } from "@/components/shared/badges";

interface UploadedImage {
  imagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

interface AIResultState {
  detected: boolean;
  category: ComplaintCategory;
  issue: string;
  description: string;
  severity: SeverityLevel;
  confidence: number;
  public_safety_risk: boolean;
  recommended_action: string;
  requires_human_review: boolean;
  detections: Array<{ label: string; confidence: number }>;
  model: string;
  aiAvailable: boolean;
  warning?: string;
}

const STEPS = [
  "Category",
  "Photos",
  "AI Detection",
  "Address & Map",
  "Details & Submit",
];

const DURATION_OPTIONS = [
  "Just noticed today",
  "2–3 days",
  "About a week",
  "2–4 weeks",
  "More than a month",
];

export function ComplaintForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Core complaint info
  const [category, setCategory] = useState<ComplaintCategory>("ROAD_DAMAGE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<SeverityLevel>("MEDIUM");
  const [publicSafetyRisk, setPublicSafetyRisk] = useState(false);
  const [locationImpact, setLocationImpact] = useState<LocationImpact>("MODERATE");
  const [durationNoticed, setDurationNoticed] = useState(DURATION_OPTIONS[1]);
  const [contactPreference, setContactPreference] = useState<"IN_APP" | "PHONE" | "EMAIL">("IN_APP");
  const [isPublic, setIsPublic] = useState(true);

  // Structured address
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [landmark, setLandmark] = useState("");
  const [latitude, setLatitude] = useState<number>(DEFAULT_MAP_CENTER[0]);
  const [longitude, setLongitude] = useState<number>(DEFAULT_MAP_CENTER[1]);

  // Upload & AI
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [aiResult, setAiResult] = useState<AIResultState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const composedAddress = [street, area, city, postalCode].filter(Boolean).join(", ");

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "complaints");
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setUploadedImages([data]);
      toast.success("Photograph uploaded successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function runAIDetection() {
    if (!selectedFile) {
      toast.error("Upload a photograph first to run AI detection.");
      return;
    }
    setDetecting(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const res = await fetch("/api/ai/detect", { method: "POST", body: formData });
      const data = (await res.json()) as AIResultState;
      if (!res.ok) throw new Error("AI detection request failed.");
      setAiResult(data);

      if (data.aiAvailable && data.detected) {
        setCategory(data.category);
        setSeverity(data.severity);
        setPublicSafetyRisk(Boolean(data.public_safety_risk));
        if (!title) setTitle(`${data.issue} reported on site`);
        if (!description) setDescription(data.description);
        toast.success(
          `AI detected: ${data.issue} (${Math.round(data.confidence * 100)}% confidence)`
        );
      } else if (data.warning) {
        toast.error(`AI warning: ${data.warning}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run AI detection.");
    } finally {
      setDetecting(false);
    }
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        toast.success("Location updated from GPS.");
      },
      () => toast.error("Unable to retrieve your location. Please click the map instead.")
    );
  }

  async function handleSubmit() {
    if (!street.trim() && !area.trim()) {
      toast.error("Please enter at least the street address or area/neighborhood.");
      setStep(3);
      return;
    }
    if (title.trim().length < 5) {
      toast.error("Please enter a concise title (at least 5 characters).");
      setStep(4);
      return;
    }
    if (description.trim().length < 10) {
      toast.error("Please describe the problem (at least 10 characters).");
      setStep(4);
      return;
    }

    const finalAddress =
      composedAddress.trim() || `${area || street} (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;

    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          severity,
          publicSafetyRisk,
          locationImpact,
          latitude,
          longitude,
          address: finalAddress,
          street,
          area,
          city,
          postalCode,
          landmark,
          durationNoticed,
          contactPreference,
          isPublic,
          images: uploadedImages,
          aiDetection: aiResult
            ? {
                detectedCategory: aiResult.category,
                detectedIssue: aiResult.issue,
                description: aiResult.description,
                severity: aiResult.severity,
                confidence: aiResult.confidence,
                publicSafetyRisk: aiResult.public_safety_risk,
                recommendedAction: aiResult.recommended_action,
                requiresHumanReview: aiResult.requires_human_review,
                detectionsJson: JSON.stringify(aiResult.detections ?? []),
                model: aiResult.model,
              }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit complaint.");

      toast.success(
        `Complaint ${data.complaint.trackingNumber} submitted!${
          data.duplicateMatchesCount > 0
            ? ` Grouped with ${data.duplicateMatchesCount} nearby report(s) in the same radius.`
            : ""
        }`
      );
      router.push(`/citizen/complaints/${data.complaint.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E2DC] bg-white p-3">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              step === idx
                ? "bg-[#C81E1E] text-white"
                : idx < step
                  ? "bg-red-50 text-[#9B1C1C]"
                  : "bg-[#FAF9F7] text-[#5C616B] hover:text-[#16191D]"
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
              {idx + 1}
            </span>
            <span className="whitespace-nowrap">{label}</span>
          </button>
        ))}
      </div>

      {/* Step Content */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-xs sm:p-7">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-[#16191D]">1. Select infrastructure category</h2>
              <p className="text-sm text-[#5C616B]">
                Choose the closest match. AI detection can automatically refine this in Step 3.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border p-4 text-left transition ${
                    category === cat
                      ? "border-[#C81E1E] bg-red-50/70 ring-1 ring-[#C81E1E]"
                      : "border-[#E5E2DC] bg-[#FAF9F7]/50 hover:border-[#C81E1E]/40"
                  }`}
                >
                  <p className="text-sm font-bold text-[#16191D]">{CATEGORY_LABELS[cat]}</p>
                  <p className="mt-1 text-xs text-[#5C616B]">{CATEGORY_TARGETS[cat]}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-[#16191D]">2. Upload infrastructure photograph</h2>
              <p className="text-sm text-[#5C616B]">
                Clear JPEG, PNG, or WebP images (max 5 MB) help AI and municipal officers assess severity.
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D6D2C9] bg-[#FAF9F7] px-6 py-12 text-center transition hover:border-[#C81E1E] hover:bg-red-50/30">
              <Camera className="mb-2 h-8 w-8 text-[#C81E1E]" />
              <span className="text-sm font-bold text-[#16191D]">
                {uploading ? "Uploading photograph..." : "Click to upload photograph"}
              </span>
              <span className="mt-1 text-xs text-[#5C616B]">PNG, JPG or WebP (max 5 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileSelect}
              />
            </label>

            {previewUrl && (
              <div className="overflow-hidden rounded-2xl border border-[#E5E2DC]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Complaint preview"
                  className="max-h-96 w-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#16191D]">3. Run AI image detection</h2>
                <p className="text-sm text-[#5C616B]">
                  Gemini 2.5 Flash analyzes damage type, severity, and public safety risk.
                </p>
              </div>
              <button
                type="button"
                onClick={runAIDetection}
                disabled={detecting || !selectedFile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C81E1E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9B1C1C] disabled:opacity-50"
              >
                {detecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {detecting ? "Analyzing image..." : "Run AI Detection"}
              </button>
            </div>

            {!selectedFile && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                No image uploaded yet. Go back to Step 2 or continue filling details manually.
              </div>
            )}

            {aiResult && (
              <div
                className={`rounded-2xl border p-5 ${
                  aiResult.aiAvailable && aiResult.detected
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-amber-200 bg-amber-50/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {aiResult.aiAvailable && aiResult.detected ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    )}
                    <h3 className="text-base font-bold text-[#16191D]">{aiResult.issue}</h3>
                    <span className="font-mono text-[10px] text-[#5C616B]">({aiResult.model})</span>
                  </div>
                  <SeverityBadge severity={aiResult.severity} />
                </div>
                <p className="mt-2 text-sm text-[#32363E]">{aiResult.description}</p>
                {aiResult.warning && (
                  <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs text-amber-800 border border-amber-200">
                    <strong>Diagnostic:</strong> {aiResult.warning}
                  </p>
                )}
                <div className="mt-3 grid gap-2 text-xs text-[#4B505A] sm:grid-cols-3">
                  <div className="rounded-lg border border-[#E5E2DC] bg-white p-2.5">
                    <strong>Category:</strong> {CATEGORY_LABELS[aiResult.category]}
                  </div>
                  <div className="rounded-lg border border-[#E5E2DC] bg-white p-2.5">
                    <strong>Confidence:</strong> {Math.round(aiResult.confidence * 100)}%
                  </div>
                  <div className="rounded-lg border border-[#E5E2DC] bg-white p-2.5">
                    <strong>Safety Risk:</strong> {aiResult.public_safety_risk ? "Yes" : "No"}
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#4B505A]">
                  <strong>Recommended action:</strong> {aiResult.recommended_action}
                </p>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#16191D]">4. Structured address & map pin</h2>
                <p className="text-sm text-[#5C616B]">
                  Accurate addresses let FixTrack AI automatically cluster nearby duplicate reports.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#16191D] hover:border-[#C81E1E]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#C81E1E]" />
                Use GPS location
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Street / Road / Building *
                </label>
                <input
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="e.g. 42 Main Boulevard, Opposite Gate 2"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Area / Neighborhood / Sector *
                </label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Sector G / Gulberg III"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Lahore"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Postal / ZIP Code
                </label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g. 54000"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Nearest Landmark
                </label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Central Plaza / Bus Stop 14"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
            </div>

            <LocationPicker
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />

            <p className="font-mono text-xs text-[#5C616B]">
              Pin: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              {composedAddress ? ` • ${composedAddress}` : ""}
            </p>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#16191D]">5. Additional details & submit</h2>
              <p className="text-sm text-[#5C616B]">
                Review or edit all fields (including AI suggestions) before publishing.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Complaint Title *
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep pothole blocking left lane on Main Boulevard"
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  How long has this existed?
                </label>
                <select
                  value={durationNoticed}
                  onChange={(e) => setDurationNoticed(e.target.value)}
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Traffic / Footfall Impact
                </label>
                <select
                  value={locationImpact}
                  onChange={(e) => setLocationImpact(e.target.value as LocationImpact)}
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                >
                  {LOCATION_IMPACTS.map((imp) => (
                    <option key={imp} value={imp}>
                      {imp}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe size, exact position, hazards to vehicles/pedestrians..."
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#16191D]">
                  Preferred Follow-up Channel
                </label>
                <select
                  value={contactPreference}
                  onChange={(e) =>
                    setContactPreference(e.target.value as "IN_APP" | "PHONE" | "EMAIL")
                  }
                  className="w-full rounded-xl border border-[#D6D2C9] px-3.5 py-2.5 text-sm focus:border-[#C81E1E] focus:outline-none"
                >
                  <option value="IN_APP">In-App Notifications</option>
                  <option value="EMAIL">Email Updates</option>
                  <option value="PHONE">Phone / SMS</option>
                </select>
              </div>

              <div className="space-y-2 pt-2 sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#16191D]">
                  <input
                    type="checkbox"
                    checked={publicSafetyRisk}
                    onChange={(e) => setPublicSafetyRisk(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#C81E1E]"
                  />
                  Immediate public safety risk (accident, electrical, fall, or flood hazard)
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#16191D]">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#C81E1E]"
                  />
                  <Globe className="h-4 w-4 text-[#C81E1E]" />
                  Publish to Community Feed so neighbors can like, comment & reshare
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#16191D] hover:bg-slate-50 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C81E1E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9B1C1C]"
          >
            Next step
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C81E1E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9B1C1C] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Complaint
          </button>
        )}
      </div>
    </div>
  );
}
