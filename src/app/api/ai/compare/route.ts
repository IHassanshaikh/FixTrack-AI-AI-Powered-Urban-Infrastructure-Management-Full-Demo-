import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { auth } from "@/lib/auth";
import { compareBeforeAfterImages } from "@/lib/ai/detection";
import { resolveSafeUploadPath } from "@/lib/storage";

function extractRelativeFile(imagePath: string): string | null {
  try {
    const u = new URL(imagePath, "http://localhost");
    return u.searchParams.get("file");
  } catch {
    return null;
  }
}

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "MUNICIPAL") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { beforePath, afterPath } = (await req.json()) as {
      beforePath?: string;
      afterPath?: string;
    };
    if (!beforePath || !afterPath) {
      return NextResponse.json({ error: "Both before and after image paths are required." }, { status: 400 });
    }

    const relBefore = extractRelativeFile(beforePath);
    const relAfter = extractRelativeFile(afterPath);
    const fullBefore = relBefore ? resolveSafeUploadPath(relBefore) : null;
    const fullAfter = relAfter ? resolveSafeUploadPath(relAfter) : null;

    if (!fullBefore || !fullAfter) {
      return NextResponse.json({ error: "Invalid image paths." }, { status: 400 });
    }

    const [bufBefore, bufAfter] = await Promise.all([
      fs.readFile(fullBefore),
      fs.readFile(fullAfter),
    ]);

    const result = await compareBeforeAfterImages(
      {
        base64: bufBefore.toString("base64"),
        mimeType: MIME_BY_EXT[path.extname(fullBefore).toLowerCase()] ?? "image/jpeg",
      },
      {
        base64: bufAfter.toString("base64"),
        mimeType: MIME_BY_EXT[path.extname(fullAfter).toLowerCase()] ?? "image/jpeg",
      }
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI compare error:", error);
    return NextResponse.json({ error: "Comparison failed." }, { status: 500 });
  }
}
