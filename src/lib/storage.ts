import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { prisma } from "./prisma";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// Vercel serverless functions reject request bodies larger than ~4.5 MB.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export type UploadFolder = "complaints" | "repairs";

export function parseRelativeUploadPath(relativeFile: string): {
  folder: UploadFolder;
  fileName: string;
} | null {
  const normalized = relativeFile.replace(/\\/g, "/");
  const match = /^(complaints|repairs)\/([a-zA-Z0-9._-]+)$/.exec(normalized);
  if (!match || match[2].includes("..")) return null;
  return {
    folder: match[1] as UploadFolder,
    fileName: match[2],
  };
}

export async function saveUploadedImage(file: File, folder: UploadFolder) {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be smaller than 4 MB.");
  }

  const ext = EXT_BY_MIME[file.type] ?? ".jpg";
  const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  // Store uploaded images in the database so they persist on serverless hosts
  // where the local filesystem is read-only and ephemeral.
  await prisma.upload.create({
    data: {
      folder,
      fileName: safeName,
      mimeType: file.type,
      sizeBytes: file.size,
      data: buffer,
    },
  });

  return {
    imagePath: `/api/uploads?file=${encodeURIComponent(`${folder}/${safeName}`)}`,
    fileName: safeName,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export async function readUploadedImage(
  relativeFile: string
): Promise<{ data: Buffer; mimeType: string } | null> {
  const parsed = parseRelativeUploadPath(relativeFile);
  if (!parsed) return null;

  const upload = await prisma.upload.findUnique({
    where: {
      folder_fileName: {
        folder: parsed.folder,
        fileName: parsed.fileName,
      },
    },
    select: { data: true, mimeType: true },
  });

  if (upload) {
    return {
      data: Buffer.from(upload.data),
      mimeType: upload.mimeType,
    };
  }

  // Backwards-compatible fallback for files in the local uploads folder
  // (used only during local development with the legacy SQLite database).
  const legacyPath = path.join(
    process.cwd(),
    "uploads",
    parsed.folder,
    parsed.fileName
  );
  try {
    const data = await fs.readFile(legacyPath);
    const ext = path.extname(legacyPath).toLowerCase();
    return {
      data,
      mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}
