import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import mongoose from "mongoose";
import connectToDB from "@/lib/dbConnect";
import Article from "@/models/Article";
import cloudinary from "@/lib/cloudinary";
import { ApiError } from "@/utils/ApiError";
import { ApiResponse } from "@/utils/ApiResponse";
import { articleUpdateSchema } from "@/validators/article.validator";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { ARTICLE_CACHE_TAG } from "@/lib/articleCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
async function getId(context) { const { id } = await context.params; return id; }
function invalidatePublicArticle(...slugs) { const namespace = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live"; revalidateTag(ARTICLE_CACHE_TAG, "max"); revalidatePath("/"); revalidatePath("/articles"); for (const slug of new Set(slugs.filter(Boolean))) { revalidateTag(`${namespace}:article:${slug}`, "max"); revalidatePath(`/articles/${slug}`); } }

export async function GET(request, context) {
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Article ID"); const isAdmin = Boolean(await getAdminSession(request)); await connectToDB(); const article = await Article.findOne(isAdmin ? { _id: id } : { _id: id, isPublished: true }).lean(); if (!article) return jsonError(404, "Article not found"); article.content = sanitizeRichHtml(article.content); return NextResponse.json(new ApiResponse(200, article, "Article fetched")); } catch (error) { console.error("Article read failed", error); return jsonError(500, "Unable to fetch Article"); }
}

export async function PUT(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Article ID"); const parsed = articleUpdateSchema.safeParse(await request.json()); if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Article data"); const updates = parsed.data; if (Object.hasOwn(updates, "content")) { updates.content = sanitizeRichHtml(updates.content); if (!hasVisibleRichText(updates.content)) return jsonError(400, "Content is required"); } await connectToDB(); const existing = await Article.findById(id); if (!existing) return jsonError(404, "Article not found"); const oldImageId = existing.thumbnailPublicId; Object.assign(existing, updates); await existing.save(); invalidatePublicArticle(existing.slug); if (updates.thumbnailPublicId && updates.thumbnailPublicId !== oldImageId && oldImageId) { try { await cloudinary.uploader.destroy(oldImageId, { resource_type: "image", invalidate: true }); } catch (error) { console.error("Old Cloudinary asset cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, existing, "Article updated")); } catch (error) { console.error("Article update failed", error); return jsonError(500, "Unable to update Article"); }
}

export async function DELETE(request, context) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const id = await getId(context); if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Article ID"); await connectToDB(); const deleted = await Article.findByIdAndDelete(id).lean(); if (!deleted) return jsonError(404, "Article not found"); invalidatePublicArticle(deleted.slug); if (deleted.thumbnailPublicId) { try { await cloudinary.uploader.destroy(deleted.thumbnailPublicId, { resource_type: "image", invalidate: true }); } catch (error) { console.error("Cloudinary asset cleanup failed", error); } } return NextResponse.json(new ApiResponse(200, deleted, "Article deleted")); } catch (error) { console.error("Article delete failed", error); return jsonError(500, "Unable to delete Article"); }
}
