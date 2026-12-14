import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { getBackend } from "@/lib/backend";
import { AppError } from "@/lib/backend/errors";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
]);

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    await requireAuth(["donor", "admin"]);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError(400, "Please choose an image file to upload.");
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      throw new AppError(400, "Only JPG, PNG, or WebP images are supported.");
    }
    if (file.size > MAX_BYTES) {
      throw new AppError(400, "Image must be 4 MB or smaller.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const backend = getBackend();
    const url = await backend.savePhoto(
      file.name,
      file.type,
      new Uint8Array(arrayBuffer)
    );

    return NextResponse.json({ url }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
