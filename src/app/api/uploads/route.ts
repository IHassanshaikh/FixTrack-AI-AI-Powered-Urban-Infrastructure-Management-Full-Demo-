import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  parseRelativeUploadPath,
  readUploadedImage,
  saveUploadedImage,
  type UploadFolder,
} from "@/lib/storage";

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

  if (!parseRelativeUploadPath(fileParam)) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  try {
    const image = await readUploadedImage(fileParam);
    if (!image) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(image.data), {
      status: 200,
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(image.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Read upload error:", error);
    return NextResponse.json({ error: "Could not load image." }, { status: 500 });
  }
}
