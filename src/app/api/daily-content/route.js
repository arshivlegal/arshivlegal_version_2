import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import DailyContent from "@/models/DailyContent";
import { ApiResponse } from "@/utils/ApiResponse";
import { ApiError } from "@/utils/ApiError";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { dailyContentCreateSchema } from "@/validators/dailyContent.validator";
import { DAILY_INSIGHT_CACHE_TAG } from "@/lib/dailyContentCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
function integerParameter(value, fallback, maximum) { if (value === null || !/^\d+$/.test(value)) return fallback; const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? Math.min(number, maximum) : fallback; }
function textSearch(value) { return value.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100); }
function invalidateDailyInsights() { revalidateTag(DAILY_INSIGHT_CACHE_TAG, "max"); revalidatePath("/"); revalidatePath("/daily-insights"); }

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: { Allow: "GET, POST, OPTIONS" } }); }
export async function GET(request) {
  try {
    await connectToDB(); const params = new URL(request.url).searchParams; const page = integerParameter(params.get("page"), 1, 10_000); const limit = integerParameter(params.get("limit"), 12, 50); const platform = params.get("platform")?.trim().slice(0, 30) || ""; const query = textSearch(params.get("query") || ""); const isAdmin = Boolean(await getAdminSession(request)); const filter = isAdmin ? {} : { isPublished: true };
    if (isAdmin && params.get("published") === "true") filter.isPublished = true;
    if (isAdmin && params.get("published") === "false") filter.isPublished = false;
    if (platform) filter.platform = platform;
    if (query) filter.$text = { $search: query };
    const projection = { title: 1, platform: 1, description: 1, externalLink: 1, thumbnail: 1, isPublished: 1, createdAt: 1 };
    const [dailyContents, total] = await Promise.all([DailyContent.find(filter, projection).sort(query ? { score: { $meta: "textScore" }, createdAt: -1 } : { createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), DailyContent.countDocuments(filter)]);
    return NextResponse.json(new ApiResponse(200, { count: dailyContents.length, total, currentPage: page, totalPages: Math.ceil(total / limit), dailyContents, searchQuery: query || null, platformFilter: platform || null }));
  } catch (error) { console.error("Daily content list failed", error); return jsonError(500, "Unable to fetch Daily Insights"); }
}
export async function POST(request) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const parsed = dailyContentCreateSchema.safeParse(await request.json()); if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid Daily Insight data"); await connectToDB(); const content = await DailyContent.create(parsed.data); invalidateDailyInsights(); return NextResponse.json(new ApiResponse(201, content, "Daily content published successfully"), { status: 201 }); } catch (error) { console.error("Daily content create failed", error); return jsonError(500, "Unable to create Daily Insight"); }
}
