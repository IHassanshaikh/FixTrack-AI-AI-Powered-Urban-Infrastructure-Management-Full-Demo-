import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { compareBeforeAfterImages } from "@/lib/ai/detection";
import { readUploadedImage } from "@/lib/storage";

function extractRelativeFile(imagePath: string): string | null {
  try {
    const u = new URL(imagePath, "http://localhost");
    return u.searchParams.get("file");
  } catch {
    return null;
  }
}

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
    const [imgBefore, imgAfter] = await Promise.all([
      relBefore ? readUploadedImage(relBefore) : null,
      relAfter ? readUploadedImage(relAfter) : null,
    ]);

    if (!imgBefore || !imgAfter) {
      return NextResponse.json({ error: "Invalid image paths." }, { status: 400 });
    }

    const result = await compareBeforeAfterImages(
      {
        base64: imgBefore.data.toString("base64"),
        mimeType: imgBefore.mimeType,
      },
      {
        base64: imgAfter.data.toString("base64"),
        mimeType: imgAfter.mimeType,
      }
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI compare error:", error);
    return NextResponse.json({ error: "Comparison failed." }, { status: 500 });
  }
}
