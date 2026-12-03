import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import mongoose from "mongoose";
import connectToDB from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import cloudinary from "@/lib/cloudinary";
import { ApiError } from "@/utils/ApiError";
import { ApiResponse } from "@/utils/ApiResponse";
import { blogUpdateSchema } from "@/validators/blog.validator";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { BLOG_CACHE_TAG } from "@/lib/blogCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(status, message) {
  return NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
}

async function getId(context) {
  const { id } = await context.params;
  return id;
}

function readTimeFromHtml(content) {
  const text = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.ceil(text.split(" ").filter(Boolean).length / 200));
}

function invalidatePublicBlog(...slugs) {
  const namespace = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
  revalidateTag(BLOG_CACHE_TAG, "max");
  revalidatePath("/");
  revalidatePath("/blogs");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidateTag(`${namespace}:blog:${slug}`, "max");
    revalidatePath(`/blogs/${slug}`);
  }
}

export async function GET(request, context) {
  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Blog ID");
    const isAdmin = Boolean(await getAdminSession(request));
    await connectToDB();
    const filter = isAdmin ? { _id: id } : { _id: id, isPublished: true };
    const blog = await Blog.findOne(filter).lean();
    if (!blog) return jsonError(404, "Blog not found");
    blog.content = sanitizeRichHtml(blog.content);
    return NextResponse.json(new ApiResponse(200, blog, "Blog fetched"));
  } catch (error) {
    console.error("Blog read failed", error);
    return jsonError(500, "Unable to fetch Blog");
  }
}

export async function PUT(request, context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Blog ID");
    const parsed = blogUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Blog data");
    const updates = parsed.data;
    if (Object.hasOwn(updates, "content")) {
      updates.content = sanitizeRichHtml(updates.content);
      if (!hasVisibleRichText(updates.content)) return jsonError(400, "Content is required");
      updates.duration = readTimeFromHtml(updates.content);
    }

    await connectToDB();
    const existing = await Blog.findById(id);
    if (!existing) return jsonError(404, "Blog not found");
    const oldImageId = existing.thumbnailPublicId;
    Object.assign(existing, updates);
    await existing.save();
    invalidatePublicBlog(existing.slug);

    if (updates.thumbnailPublicId && updates.thumbnailPublicId !== oldImageId && oldImageId) {
      try {
        await cloudinary.uploader.destroy(oldImageId, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.error("Old Cloudinary asset cleanup failed", error);
      }
    }
    return NextResponse.json(new ApiResponse(200, existing, "Blog updated"));
  } catch (error) {
    console.error("Blog update failed", error);
    return jsonError(500, "Unable to update Blog");
  }
}

export async function DELETE(request, context) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const id = await getId(context);
    if (!mongoose.Types.ObjectId.isValid(id)) return jsonError(400, "Invalid Blog ID");
    await connectToDB();
    const deleted = await Blog.findByIdAndDelete(id).lean();
    if (!deleted) return jsonError(404, "Blog not found");
    invalidatePublicBlog(deleted.slug);

    if (deleted.thumbnailPublicId) {
      try {
        await cloudinary.uploader.destroy(deleted.thumbnailPublicId, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.error("Cloudinary asset cleanup failed", error);
      }
    }
    return NextResponse.json(new ApiResponse(200, deleted, "Blog deleted"));
  } catch (error) {
    console.error("Blog delete failed", error);
    return jsonError(500, "Unable to delete Blog");
  }
}
