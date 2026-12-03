import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import cloudinary from "@/lib/cloudinary";
import { requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const FOLDER = "arshivLegal/uploads";

function detectFileType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { extension: "jpg", resourceType: "image" };
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { extension: "png", resourceType: "image" };
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { extension: "webp", resourceType: "image" };
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") return { extension: "pdf", resourceType: "raw" };
  return null;
}

function uploadBuffer(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
    stream.end(buffer);
  });
}

export async function POST(request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    if (![process.env.CLOUDINARY_CLOUD_NAME, process.env.CLOUDINARY_API_KEY, process.env.CLOUDINARY_API_SECRET].every(Boolean)) {
      console.error("Cloudinary environment variables are missing");
      return NextResponse.json({ success: false, message: "Upload service is not configured" }, { status: 503 });
    }
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file.arrayBuffer !== "function" || typeof file.size !== "number") {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ success: false, message: "Files must be between 1 byte and 5 MB" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectFileType(buffer);
    if (!detected) {
      return NextResponse.json(
        { success: false, message: "Only JPEG, PNG, WebP, and PDF files are allowed" },
        { status: 415 }
      );
    }

    const result = await uploadBuffer(buffer, {
      folder: FOLDER,
      resource_type: detected.resourceType,
      allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
      public_id: randomUUID(),
      overwrite: false,
      unique_filename: false,
      use_filename: false,
    });

    return NextResponse.json({
      success: true,
      message: "File uploaded successfully",
      data: {
        url: result.secure_url,
        public_id: result.public_id,
        resource_type: result.resource_type,
      },
    });
  } catch (error) {
    console.error("Cloudinary upload failed", error);
    return NextResponse.json({ success: false, message: "Upload failed" }, { status: 500 });
  }
}
