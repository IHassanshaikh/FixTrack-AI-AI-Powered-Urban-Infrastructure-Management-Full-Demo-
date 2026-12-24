import path from "path";
import fs from "fs/promises";
import crypto from "crypto";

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

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadFolder = "complaints" | "repairs";

export function getUploadRoot() {
  return path.join(process.cwd(), "uploads");
}

export async function saveUploadedImage(file: File, folder: UploadFolder) {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be smaller than 5 MB.");
  }

  const ext = EXT_BY_MIME[file.type] ?? ".jpg";
  const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const targetDir = path.join(getUploadRoot(), folder);
  await fs.mkdir(targetDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  const fullPath = path.join(targetDir, safeName);
  await fs.writeFile(fullPath, buffer);

  return {
    imagePath: `/api/uploads?file=${encodeURIComponent(`${folder}/${safeName}`)}`,
    fileName: safeName,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export function resolveSafeUploadPath(relativeFile: string): string | null {
  const normalized = relativeFile.replace(/\\/g, "/");
  if (normalized.includes("..") || !/^(complaints|repairs)\/[a-zA-Z0-9._-]+$/.test(normalized)) {
    return null;
  }
  return path.join(getUploadRoot(), normalized);
}
