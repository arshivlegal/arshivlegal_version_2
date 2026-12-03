import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import mongoose from "mongoose";
import connectToDB from "@/lib/dbConnect";
import CaseStudy from "@/models/CaseStudy";
import cloudinary from "@/lib/cloudinary";
import { ApiError } from "@/utils/ApiError";
import { ApiResponse } from "@/utils/ApiResponse";
import { caseStudyUpdateSchema } from "@/validators/caseStudy.validator";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { CASE_STUDY_CACHE_TAG } from "@/lib/caseStudyCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(status, message) {
  return NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
}

async function getId(context) {
  const { id } = await context.params;
  return id;
}

function invalidatePublicCaseStudy(...slugs) {
  revalidateTag(CASE_STUDY_CACHE_TAG, "max");
  revalidatePath("/case-studies");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidateTag(`case-study:${slug}`, "max");
    revalidatePath(`/case-studies/${slug}`);
  }
}

export async function GET(request, context) {
  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid case study ID");
    const isAdmin = Boolean(await getAdminSession(request));
    await connectToDB();
    const filter = isAdmin ? { _id: id } : { _id: id, isPublished: true };
    const caseStudy = await CaseStudy.findOne(filter).lean();
    if (!caseStudy) return jsonError(404, "Case study not found");
    // Old records may predate the write-time sanitizer. Never return their raw HTML.
    caseStudy.content = sanitizeRichHtml(caseStudy.content);
    return NextResponse.json(new ApiResponse(200, caseStudy, "Case study fetched"));
  } catch (error) {
    console.error("Case-study read failed", error);
    return jsonError(500, "Unable to fetch case study");
  }
}

export async function PUT(request, context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid case study ID");
    const parsed = caseStudyUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid case-study data");
    const updates = parsed.data;
    if (Object.hasOwn(updates, "content")) {
      updates.content = sanitizeRichHtml(updates.content);
      if (!hasVisibleRichText(updates.content)) return jsonError(400, "Content is required");
    }

    await connectToDB();
    const existing = await CaseStudy.findById(id);
    if (!existing) return jsonError(404, "Case study not found");
    const oldImageId = existing.heroImagePublicId;
    Object.assign(existing, updates);
    await existing.save();
    invalidatePublicCaseStudy(existing.slug);

    if (updates.heroImagePublicId && updates.heroImagePublicId !== oldImageId) {
      try {
        await cloudinary.uploader.destroy(oldImageId, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.error("Old Cloudinary asset cleanup failed", error);
      }
    }
    return NextResponse.json(new ApiResponse(200, existing, "Case study updated"));
  } catch (error) {
    console.error("Case-study update failed", error);
    return jsonError(500, "Unable to update case study");
  }
}

export async function DELETE(request, context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid case study ID");
    await connectToDB();
    const deleted = await CaseStudy.findByIdAndDelete(id).lean();
    if (!deleted) return jsonError(404, "Case study not found");
    invalidatePublicCaseStudy(deleted.slug);

    if (deleted.heroImagePublicId) {
      try {
        await cloudinary.uploader.destroy(deleted.heroImagePublicId, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.error("Cloudinary asset cleanup failed", error);
      }
    }
    return NextResponse.json(new ApiResponse(200, deleted, "Case study deleted"));
  } catch (error) {
    console.error("Case-study delete failed", error);
    return jsonError(500, "Unable to delete case study");
  }
}
