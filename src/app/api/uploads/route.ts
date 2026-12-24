import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { auth } from "@/lib/auth";
import {
  resolveSafeUploadPath,
  saveUploadedImage,
  type UploadFolder,
} from "@/lib/storage";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") || "complaints");
    const folder: UploadFolder = rawFolder === "repairs" ? "repairs" : "complaints";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const saved = await saveUploadedImage(file, folder);
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 }
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const fileParam = searchParams.get("file");
  if (!fileParam) {
    return NextResponse.json({ error: "Missing file parameter." }, { status: 400 });
  }

  const safePath = resolveSafeUploadPath(fileParam);
  if (!safePath) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  try {
    const buffer = await fs.readFile(safePath);
    const ext = path.extname(safePath).toLowerCase();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
