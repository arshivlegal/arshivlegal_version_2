import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import mongoose from "mongoose";
import connectToDB from "@/lib/dbConnect";
import DailyContent from "@/models/DailyContent";
import cloudinary from "@/lib/cloudinary";
import { ApiError } from "@/utils/ApiError";
import { ApiResponse } from "@/utils/ApiResponse";
import { dailyContentUpdateSchema } from "@/validators/dailyContent.validator";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { DAILY_INSIGHT_CACHE_TAG } from "@/lib/dailyContentCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
async function getId(context) { const { id } = await context.params; return id; }
function invalidateDailyInsights() { revalidateTag(DAILY_INSIGHT_CACHE_TAG, "max"); revalidatePath("/"); revalidatePath("/daily-insights"); }

export async function GET(request, context) {
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); const isAdmin = Boolean(await getAdminSession(request)); await connectToDB(); const content = await DailyContent.findOne(isAdmin ? { _id: id } : { _id: id, isPublished: true }).lean(); if (!content) return jsonError(404, "Content not found"); return NextResponse.json(new ApiResponse(200, content, "Content fetched")); } catch (error) { console.error("Daily content read failed", error); return jsonError(500, "Unable to fetch Daily Insight"); }
}
export async function PUT(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); const parsed = dailyContentUpdateSchema.safeParse(await request.json()); if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Daily Insight data"); await connectToDB(); const existing = await DailyContent.findById(id); if (!existing) return jsonError(404, "Content not found"); const oldImageId = existing.thumbnailPublicId; Object.assign(existing, parsed.data); await existing.save(); invalidateDailyInsights(); if (parsed.data.thumbnailPublicId && parsed.data.thumbnailPublicId !== oldImageId && oldImageId) { try { await cloudinary.uploader.destroy(oldImageId, { resource_type: "image", invalidate: true }); } catch (error) { console.error("Old Cloudinary asset cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, existing, "Content updated")); } catch (error) { console.error("Daily content update failed", error); return jsonError(500, "Unable to update Daily Insight"); }
}
export async function DELETE(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); await connectToDB(); const deleted = await DailyContent.findByIdAndDelete(id).lean(); if (!deleted) return jsonError(404, "Content not found"); invalidateDailyInsights(); if (deleted.thumbnailPublicId) { try { await cloudinary.uploader.destroy(deleted.thumbnailPublicId, { resource_type: "image", invalidate: true }); } catch (error) { console.error("Cloudinary asset cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, deleted, "Content deleted")); } catch (error) { console.error("Daily content delete failed", error); return jsonError(500, "Unable to delete Daily Insight"); }
}
