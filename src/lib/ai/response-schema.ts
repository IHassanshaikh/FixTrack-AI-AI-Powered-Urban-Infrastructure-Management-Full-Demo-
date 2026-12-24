import { z } from "zod";
import { CATEGORIES, SEVERITIES } from "../constants";

export const aiDetectionResponseSchema = z.object({
  detected: z.boolean(),
  category: z.enum(CATEGORIES).catch("ROAD_DAMAGE"),
  issue: z.string().min(1).default("Infrastructure Issue"),
  description: z.string().min(1).default("Visible infrastructure issue detected."),
  severity: z.enum(SEVERITIES).catch("MEDIUM"),
  confidence: z.number().min(0).max(1).default(0.5),
  detections: z
    .array(
      z.object({
        label: z.string(),
        confidence: z.number().min(0).max(1).default(0.5),
        bounding_box: z
          .object({
            x: z.number().min(0).max(1),
            y: z.number().min(0).max(1),
            width: z.number().min(0).max(1),
            height: z.number().min(0).max(1),
          })
          .optional(),
      })
    )
    .default([]),
  public_safety_risk: z.boolean().default(false),
  recommended_action: z
    .string()
    .default("Schedule a municipal inspection to assess the issue."),
  requires_human_review: z.boolean().default(true),
});

export type AIDetectionResult = z.infer<typeof aiDetectionResponseSchema> & {
  model: string;
  aiAvailable: boolean;
  warning?: string;
};

export const aiCompareResponseSchema = z.object({
  resolved_assessment: z.enum(["LIKELY_RESOLVED", "PARTIALLY_RESOLVED", "NOT_RESOLVED", "UNCLEAR"]),
  confidence: z.number().min(0).max(1).default(0.5),
  summary: z.string().min(1),
  requires_human_review: z.boolean().default(true),
});

export type AICompareResult = z.infer<typeof aiCompareResponseSchema> & {
  model: string;
  aiAvailable: boolean;
  warning?: string;
};
