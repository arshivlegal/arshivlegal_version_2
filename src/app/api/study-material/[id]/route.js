import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import mongoose from "mongoose";
import connectToDB from "@/lib/dbConnect";
import StudyMaterial from "@/models/StudyMaterial";
import cloudinary from "@/lib/cloudinary";
import { ApiError } from "@/utils/ApiError";
import { ApiResponse } from "@/utils/ApiResponse";
import { studyMaterialUpdateSchema } from "@/validators/studyMaterial.validator";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { STUDY_MATERIAL_CACHE_TAG } from "@/lib/studyMaterialCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
async function getId(context) { const { id } = await context.params; return id; }
function invalidateKnowledgeHub() { revalidateTag(STUDY_MATERIAL_CACHE_TAG, "max"); revalidatePath("/"); revalidatePath("/knowledge-hub"); }

export async function GET(request, context) {
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); const isAdmin = Boolean(await getAdminSession(request)); await connectToDB(); const material = await StudyMaterial.findOne(isAdmin ? { _id: id } : { _id: id, isPublished: true }).lean(); if (!material) return jsonError(404, "Material not found"); return NextResponse.json(new ApiResponse(200, material, "Material fetched")); } catch (error) { console.error("Study material read failed", error); return jsonError(500, "Unable to fetch study material"); }
}
export async function PUT(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); const parsed = studyMaterialUpdateSchema.safeParse(await request.json()); if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid study material"); await connectToDB(); const existing = await StudyMaterial.findById(id); if (!existing) return jsonError(404, "Material not found"); const oldPdfPublicId = existing.pdfPublicId; Object.assign(existing, parsed.data); await existing.save(); invalidateKnowledgeHub(); if (parsed.data.pdfPublicId && parsed.data.pdfPublicId !== oldPdfPublicId && oldPdfPublicId) { try { await cloudinary.uploader.destroy(oldPdfPublicId, { resource_type: "raw", invalidate: true }); } catch (error) { console.error("Old Cloudinary PDF cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, existing, "Material updated")); } catch (error) { console.error("Study material update failed", error); return jsonError(500, "Unable to update study material"); }
}
export async function DELETE(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid ID"); await connectToDB(); const deleted = await StudyMaterial.findByIdAndDelete(id).lean(); if (!deleted) return jsonError(404, "Material not found"); invalidateKnowledgeHub(); if (deleted.pdfPublicId) { try { await cloudinary.uploader.destroy(deleted.pdfPublicId, { resource_type: "raw", invalidate: true }); } catch (error) { console.error("Cloudinary PDF cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, deleted, "Material deleted")); } catch (error) { console.error("Study material delete failed", error); return jsonError(500, "Unable to delete study material"); }
}
