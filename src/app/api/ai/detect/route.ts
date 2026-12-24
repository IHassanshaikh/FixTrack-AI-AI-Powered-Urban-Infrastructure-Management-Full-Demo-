import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { analyzeInfrastructureImage } from "@/lib/ai/detection";
import { MAX_UPLOAD_BYTES } from "@/lib/storage";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload an image file." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported." },
        { status: 400 }
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const result = await analyzeInfrastructureImage(base64, file.type);

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI detect route error:", error);
    return NextResponse.json({ error: "AI detection request failed." }, { status: 500 });
  }
}
