import fs from "fs/promises";
import path from "path";
import { prisma } from "../src/lib/prisma";

/**
 * Copies a demo photo from public/demo into the Upload table so seeded
 * complaints keep working on serverless deployments (where local files are
 * not persisted). Returns the existing record if it was already seeded.
 */
export async function ensureSeedUpload(relativePath: string) {
  const [folder, fileName] = relativePath.split("/");
  if (!folder || !fileName) {
    throw new Error(`Invalid seed image path: ${relativePath}`);
  }

  const existing = await prisma.upload.findUnique({
    where: { folder_fileName: { folder, fileName } },
  });
  if (existing) return existing;

  const sourcePath = path.join(process.cwd(), "public", "demo", fileName);
  const data = await fs.readFile(sourcePath);

  return prisma.upload.create({
    data: {
      folder,
      fileName,
      mimeType: "image/jpeg",
      sizeBytes: data.byteLength,
      data,
    },
  });
}
