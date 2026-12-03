import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import slugify from "slugify";
import connectToDB from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import { ApiResponse } from "@/utils/ApiResponse";
import { ApiError } from "@/utils/ApiError";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { blogCreateSchema } from "@/validators/blog.validator";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { BLOG_CACHE_TAG } from "@/lib/blogCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(status, message) {
  return NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
}

function integerParameter(value, fallback, maximum) {
  if (value === null || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

function textSearch(value) {
  return value.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

function readTimeFromHtml(content) {
  const text = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.ceil(text.split(" ").filter(Boolean).length / 200));
}

async function uniqueSlug(title) {
  const base = slugify(title, { lower: true, strict: true, trim: true }) || "blog";
  for (let suffix = 0; suffix < 100; suffix += 1) {
    const slug = suffix === 0 ? base : `${base}-${suffix}`;
    if (!(await Blog.exists({ slug }))) return slug;
  }
  throw new ApiError(409, "Could not allocate a unique Blog URL");
}

function invalidatePublicBlog(slug) {
  const namespace = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
  revalidateTag(BLOG_CACHE_TAG, "max");
  revalidateTag(`${namespace}:blog:${slug}`, "max");
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath(`/blogs/${slug}`);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { Allow: "GET, POST, OPTIONS" } });
}

export async function GET(request) {
  try {
    await connectToDB();
    const searchParams = new URL(request.url).searchParams;
    const page = integerParameter(searchParams.get("page"), 1, 10_000);
    const limit = integerParameter(searchParams.get("limit"), 10, 50);
    const category = searchParams.get("category")?.trim().slice(0, 80) || "";
    const query = textSearch(searchParams.get("query") || "");
    const isAdmin = Boolean(await getAdminSession(request));
    const filter = isAdmin ? {} : { isPublished: true };

    if (isAdmin && searchParams.get("published") === "true") filter.isPublished = true;
    if (isAdmin && searchParams.get("published") === "false") filter.isPublished = false;
    if (category) filter.category = category;
    if (query) filter.$text = { $search: query };

    const projection = {
      title: 1, description: 1, category: 1, tags: 1, slug: 1,
      thumbnail: 1, duration: 1, createdAt: 1, isPublished: 1,
    };
    const [blogs, total] = await Promise.all([
      Blog.find(filter, projection)
        .sort(query ? { score: { $meta: "textScore" }, createdAt: -1 } : { createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Blog.countDocuments(filter),
    ]);

    return NextResponse.json(new ApiResponse(200, {
      count: blogs.length,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      blogs,
      searchQuery: query || null,
      categoryFilter: category || null,
    }));
  } catch (error) {
    console.error("Blog list failed", error);
    return jsonError(500, "Unable to fetch blogs");
  }
}

export async function POST(request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const parsed = blogCreateSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Blog data");
    const data = parsed.data;
    const content = sanitizeRichHtml(data.content);
    if (!hasVisibleRichText(content)) return jsonError(400, "Content is required");

    await connectToDB();
    const slug = await uniqueSlug(data.title);
    const blog = await Blog.create({
      ...data,
      content,
      duration: readTimeFromHtml(content),
      slug,
    });
    invalidatePublicBlog(slug);
    return NextResponse.json(new ApiResponse(201, blog, "Blog created successfully"), { status: 201 });
  } catch (error) {
    console.error("Blog create failed", error);
    if (error?.code === 11000) return jsonError(409, "A Blog with that URL already exists; please submit again");
    if (error instanceof ApiError) return jsonError(error.statusCode, error.message);
    return jsonError(500, "Unable to create Blog");
  }
}
