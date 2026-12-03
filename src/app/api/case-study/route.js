import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import slugify from "slugify";
import connectToDB from "@/lib/dbConnect";
import CaseStudy from "@/models/CaseStudy";
import { ApiResponse } from "@/utils/ApiResponse";
import { ApiError } from "@/utils/ApiError";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { caseStudyCreateSchema } from "@/validators/caseStudy.validator";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";
import { CASE_STUDY_CACHE_TAG } from "@/lib/caseStudyCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(status, message) {
  return NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
}

function integerParameter(value, fallback, maximum) {
  if (value === null) return fallback;
  if (!/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, maximum) : fallback;
}

function textSearch(value) {
  // MongoDB text search, rather than a user-controlled RegExp. Restrict its mini-language too.
  return value.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

async function uniqueSlug(title) {
  const base = slugify(title, { lower: true, strict: true, trim: true }) || "case-study";
  for (let suffix = 0; suffix < 100; suffix += 1) {
    const slug = suffix === 0 ? base : `${base}-${suffix}`;
    // The unique index remains the source of truth for concurrent writers.
    if (!(await CaseStudy.exists({ slug }))) return slug;
  }
  throw new ApiError(409, "Could not allocate a unique URL slug");
}

function invalidatePublicCaseStudy(slug) {
  revalidateTag(CASE_STUDY_CACHE_TAG, "max");
  revalidateTag(`${process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live"}:case-study:${slug}`, "max");
  revalidatePath("/case-studies");
  revalidatePath(`/case-studies/${slug}`);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { Allow: "GET, POST, OPTIONS" } });
}

// Unauthenticated callers can only see published summary fields. A verified admin session
// preserves the existing dashboard list behavior and can see publication state/drafts.
export async function GET(request) {
  try {
    await connectToDB();
    const searchParams = new URL(request.url).searchParams;
    const page = integerParameter(searchParams.get("page"), 1, 10_000);
    const limit = integerParameter(searchParams.get("limit"), 10, 50);
    const category = searchParams.get("category")?.trim() || "";
    const query = textSearch(searchParams.get("query") || "");
    const isAdmin = Boolean(await getAdminSession(request));
    const filter = isAdmin ? {} : { isPublished: true };

    if (isAdmin && searchParams.get("published") === "true") filter.isPublished = true;
    if (isAdmin && searchParams.get("published") === "false") filter.isPublished = false;
    if (category) filter.category = category.slice(0, 80);
    if (query) filter.$text = { $search: query };

    const projection = {
      title: 1, court: 1, dateOfJudgment: 1, overview: 1, category: 1,
      slug: 1, heroImage: 1, isPublished: 1, createdAt: 1,
    };
    const [caseStudies, total] = await Promise.all([
      CaseStudy.find(filter, projection)
        .sort(query ? { score: { $meta: "textScore" }, dateOfJudgment: -1 } : { dateOfJudgment: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CaseStudy.countDocuments(filter),
    ]);

    return NextResponse.json(new ApiResponse(200, {
      count: caseStudies.length,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      caseStudies,
      searchQuery: query || null,
      categoryFilter: category || null,
    }));
  } catch (error) {
    console.error("Case-study list failed", error);
    return jsonError(500, "Unable to fetch case studies");
  }
}

export async function POST(request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { response } = await requireAdmin(request);
  if (response) return response;

  try {
    const body = await request.json();
    const parsed = caseStudyCreateSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid case-study data");

    const data = parsed.data;
    const content = sanitizeRichHtml(data.content);
    if (!hasVisibleRichText(content)) return jsonError(400, "Content is required");

    await connectToDB();
    const slug = await uniqueSlug(data.title);
    const caseStudy = await CaseStudy.create({ ...data, content, slug });
    invalidatePublicCaseStudy(slug);

    return NextResponse.json(new ApiResponse(201, caseStudy, "Case study created successfully"), { status: 201 });
  } catch (error) {
    console.error("Case-study create failed", error);
    if (error?.code === 11000) return jsonError(409, "A case study with that URL already exists; please submit again");
    if (error instanceof ApiError) return jsonError(error.statusCode, error.message);
    return jsonError(500, "Unable to create case study");
  }
}
