export const DETECTION_PROMPT = `You are an infrastructure inspection assistant for a municipal complaint system called FixTrack AI.
Analyze the uploaded photograph carefully and return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):

{
  "detected": true,
  "category": "ROAD_DAMAGE",
  "issue": "Short name of issue (e.g. Pothole, Pipe Leak, Open Manhole, Blocked Drain, Garbage Accumulation, Damaged Streetlight)",
  "description": "One or two concise sentences describing what is visible.",
  "severity": "LOW | MEDIUM | HIGH | CRITICAL",
  "confidence": 0.0,
  "detections": [
    {
      "label": "Specific visible defect",
      "confidence": 0.0
    }
  ],
  "public_safety_risk": true,
  "recommended_action": "Practical inspection or repair recommendation.",
  "requires_human_review": true
}

Allowed category values:
- ROAD_DAMAGE (potholes, cracks, broken surfaces)
- WATER_INFRASTRUCTURE (pipe leaks, water leakage)
- DRAINAGE (blocked drains, overflowing sewage)
- PUBLIC_SAFETY (open manholes, damaged sidewalks)
- WASTE_MANAGEMENT (garbage accumulation, illegal dumping)
- ELECTRICITY (damaged streetlights, exposed wiring)

Rules:
- If the image is blurry, irrelevant, or shows no infrastructure issue, set "detected": false and explain in "description".
- Only include "bounding_box" if you are genuinely confident in normalized [0..1] coordinates; otherwise omit it.
- Always set "requires_human_review": true.`;

export const COMPARE_PROMPT = `You are comparing a BEFORE infrastructure complaint photograph (first image) with an AFTER repair evidence photograph (second image).
Return ONLY valid JSON matching this structure (no markdown fences):

{
  "resolved_assessment": "LIKELY_RESOLVED | PARTIALLY_RESOLVED | NOT_RESOLVED | UNCLEAR",
  "confidence": 0.0,
  "summary": "Brief objective comparison noting what changed.",
  "requires_human_review": true
}`;
