import { GoogleGenerativeAI } from "@google/generative-ai";
import { COMPARE_PROMPT, DETECTION_PROMPT } from "./prompts";
import {
  aiCompareResponseSchema,
  aiDetectionResponseSchema,
  type AICompareResult,
  type AIDetectionResult,
} from "./response-schema";

function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Model did not return valid JSON.");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function getModelCandidates(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const defaults = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite"];
  return Array.from(new Set([configured, ...defaults].filter(Boolean) as string[]));
}

export async function analyzeInfrastructureImage(
  base64Data: string,
  mimeType: string
): Promise<AIDetectionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const candidates = getModelCandidates();

  if (!apiKey) {
    return {
      detected: false,
      category: "ROAD_DAMAGE",
      issue: "Manual review required",
      description:
        "Gemini API key is not configured on this server. Please select the category, description, and severity manually.",
      severity: "MEDIUM",
      confidence: 0,
      detections: [],
      public_safety_risk: false,
      recommended_action: "Add GEMINI_API_KEY to .env to enable live AI image detection.",
      requires_human_review: true,
      model: candidates[0],
      aiAvailable: false,
      warning: "GEMINI_API_KEY not configured — using manual fallback.",
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = "AI analysis failed.";

  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });
      const result = await model.generateContent([
        DETECTION_PROMPT,
        {
          inlineData: {
            data: base64Data,
            mimeType,
          },
        },
      ]);

      const rawText = result.response.text();
      const parsedJson = extractJson(rawText);
      const validated = aiDetectionResponseSchema.parse(parsedJson);

      return {
        ...validated,
        model: modelName,
        aiAvailable: true,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      console.error(`Gemini detection failed on ${modelName}:`, lastError);
    }
  }

  return {
    detected: false,
    category: "ROAD_DAMAGE",
    issue: "AI analysis unavailable",
    description:
      "Automated image analysis could not be completed. You can continue submitting manually.",
    severity: "MEDIUM",
    confidence: 0,
    detections: [],
    public_safety_risk: false,
    recommended_action: "Proceed with manual classification for municipal officer review.",
    requires_human_review: true,
    model: candidates[0],
    aiAvailable: false,
    warning: lastError.slice(0, 180),
  };
}

export async function compareBeforeAfterImages(
  before: { base64: string; mimeType: string },
  after: { base64: string; mimeType: string }
): Promise<AICompareResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const candidates = getModelCandidates();

  if (!apiKey) {
    return {
      resolved_assessment: "UNCLEAR",
      confidence: 0,
      summary: "Gemini API key is not configured. Please verify the before and after photos manually.",
      requires_human_review: true,
      model: candidates[0],
      aiAvailable: false,
      warning: "GEMINI_API_KEY not configured.",
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = "Comparison error";

  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });
      const result = await model.generateContent([
        COMPARE_PROMPT,
        { inlineData: { data: before.base64, mimeType: before.mimeType } },
        { inlineData: { data: after.base64, mimeType: after.mimeType } },
      ]);

      const parsedJson = extractJson(result.response.text());
      const validated = aiCompareResponseSchema.parse(parsedJson);
      return {
        ...validated,
        model: modelName,
        aiAvailable: true,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      console.error(`Gemini compare failed on ${modelName}:`, lastError);
    }
  }

  return {
    resolved_assessment: "UNCLEAR",
    confidence: 0,
    summary: "Automated comparison failed. Please inspect the images manually.",
    requires_human_review: true,
    model: candidates[0],
    aiAvailable: false,
    warning: lastError.slice(0, 180),
  };
}
