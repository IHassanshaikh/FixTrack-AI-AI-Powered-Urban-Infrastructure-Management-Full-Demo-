import { z } from "zod";
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  LOCATION_IMPACTS,
  SEVERITIES,
} from "./constants";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createComplaintSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(160),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000),
  category: z.enum(CATEGORIES),
  severity: z.enum(SEVERITIES).default("MEDIUM"),
  publicSafetyRisk: z.boolean().default(false),
  locationImpact: z.enum(LOCATION_IMPACTS).default("MODERATE"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().trim().min(3, "Address is required").max(300),
  street: z.string().trim().max(150).optional().or(z.literal("")),
  area: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  landmark: z.string().trim().max(160).optional().or(z.literal("")),
  durationNoticed: z.string().trim().max(60).optional().or(z.literal("")),
  contactPreference: z.enum(["IN_APP", "PHONE", "EMAIL"]).default("IN_APP"),
  isPublic: z.boolean().default(true),
  images: z
    .array(
      z.object({
        imagePath: z.string().min(1),
        fileName: z.string().min(1),
        mimeType: z.string().min(1),
        sizeBytes: z.number().positive(),
      })
    )
    .optional()
    .default([]),
  aiDetection: z
    .object({
      detectedCategory: z.string().nullable().optional(),
      detectedIssue: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      severity: z.string().nullable().optional(),
      confidence: z.number().min(0).max(1).optional(),
      publicSafetyRisk: z.boolean().optional(),
      recommendedAction: z.string().nullable().optional(),
      requiresHumanReview: z.boolean().optional(),
      detectionsJson: z.string().nullable().optional(),
      model: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export const updateComplaintSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  priorityScore: z.number().int().min(0).max(100).optional(),
  priorityReason: z.string().trim().max(500).optional(),
  rejectionReason: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const createAssignmentSchema = z.object({
  complaintId: z.string().min(1),
  teamId: z.string().min(1),
  workerId: z.string().optional().nullable(),
  instructions: z.string().trim().max(1000).optional(),
});

export const updateAssignmentSchema = z.object({
  status: z.enum(["ASSIGNED", "IN_PROGRESS", "REPAIR_SUBMITTED", "VERIFIED", "RETURNED"]),
  notes: z.string().trim().max(1000).optional(),
  evidence: z
    .array(
      z.object({
        imagePath: z.string().min(1),
        evidenceType: z.enum(["BEFORE", "AFTER", "PROGRESS"]).default("AFTER"),
        notes: z.string().max(500).optional(),
      })
    )
    .optional(),
});

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(100),
  specialty: z.string().trim().min(2).max(50),
  description: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
});
