import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import slugify from "slugify";
import connectToDB from "@/lib/dbConnect";
import Article from "@/models/Article";
import { ApiResponse } from "@/utils/ApiResponse";
import { ApiError } from "@/utils/ApiError";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { articleCreateSchema } from "@/validators/article.validator";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { ARTICLE_CACHE_TAG } from "@/lib/articleCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
function integerParameter(value, fallback, maximum) { if (value === null || !/^\d+$/.test(value)) return fallback; const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? Math.min(number, maximum) : fallback; }
function textSearch(value) { return value.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100); }
async function uniqueSlug(title) { const base = slugify(title, { lower: true, strict: true, trim: true }) || "article"; for (let suffix = 0; suffix < 100; suffix += 1) { const slug = suffix ? `${base}-${suffix}` : base; if (!(await Article.exists({ slug }))) return slug; } throw new ApiError(409, "Could not allocate a unique Article URL"); }
function invalidatePublicArticle(slug) { const namespace = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live"; revalidateTag(ARTICLE_CACHE_TAG, "max"); revalidateTag(`${namespace}:article:${slug}`, "max"); revalidatePath("/"); revalidatePath("/articles"); revalidatePath(`/articles/${slug}`); }

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: { Allow: "GET, POST, OPTIONS" } }); }

export async function GET(request) {
  try {
    await connectToDB();
    const params = new URL(request.url).searchParams;
    const page = integerParameter(params.get("page"), 1, 10_000);
    const limit = integerParameter(params.get("limit"), 10, 50);
    const category = params.get("category")?.trim().slice(0, 80) || "";
    const query = textSearch(params.get("query") || "");
    const isAdmin = Boolean(await getAdminSession(request));
    const filter = isAdmin ? {} : { isPublished: true };
    if (isAdmin && params.get("published") === "true") filter.isPublished = true;
    if (isAdmin && params.get("published") === "false") filter.isPublished = false;
    if (category) filter.category = category;
    if (query) filter.$text = { $search: query };
    const projection = { title: 1, author: 1, dateOfPublishing: 1, category: 1, excerpt: 1, slug: 1, thumbnail: 1, isPublished: 1, createdAt: 1 };
    const [articles, total] = await Promise.all([Article.find(filter, projection).sort(query ? { score: { $meta: "textScore" }, dateOfPublishing: -1 } : { dateOfPublishing: -1 }).skip((page - 1) * limit).limit(limit).lean(), Article.countDocuments(filter)]);
    return NextResponse.json(new ApiResponse(200, { count: articles.length, total, currentPage: page, totalPages: Math.ceil(total / limit), articles, searchQuery: query || null, categoryFilter: category || null }));
  } catch (error) { console.error("Article list failed", error); return jsonError(500, "Unable to fetch articles"); }
}

export async function POST(request) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try {
    const parsed = articleCreateSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Article data");
    const data = parsed.data; const content = sanitizeRichHtml(data.content);
    if (!hasVisibleRichText(content)) return jsonError(400, "Content is required");
    await connectToDB(); const slug = await uniqueSlug(data.title);
    const article = await Article.create({ ...data, content, slug });
    invalidatePublicArticle(slug);
    return NextResponse.json(new ApiResponse(201, article, "Article published successfully"), { status: 201 });
  } catch (error) { console.error("Article create failed", error); if (error?.code === 11000) return jsonError(409, "An Article with that URL already exists; please submit again"); if (error instanceof ApiError) return jsonError(error.statusCode, error.message); return jsonError(500, "Unable to create Article"); }
}
