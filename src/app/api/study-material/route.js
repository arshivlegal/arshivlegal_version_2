import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import StudyMaterial from "@/models/StudyMaterial";
import { ApiResponse } from "@/utils/ApiResponse";
import { ApiError } from "@/utils/ApiError";
import { getAdminSession, requireAdmin, requireSameOrigin } from "@/lib/requestSecurity";
import { studyMaterialCreateSchema } from "@/validators/studyMaterial.validator";
import { STUDY_MATERIAL_CACHE_TAG } from "@/lib/studyMaterialCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonError = (status, message) => NextResponse.json(new ApiError(status, message), { status, headers: { "Cache-Control": "no-store" } });
function invalidateKnowledgeHub() { revalidateTag(STUDY_MATERIAL_CACHE_TAG, "max"); revalidatePath("/"); revalidatePath("/knowledge-hub"); }

export async function GET(request) {
  try {
    await connectToDB();
    const isAdmin = Boolean(await getAdminSession(request));
    const requestedPublished = new URL(request.url).searchParams.get("published");
    const filter = isAdmin ? (requestedPublished === "true" ? { isPublished: true } : requestedPublished === "false" ? { isPublished: false } : {}) : { isPublished: true };
    const materials = await StudyMaterial.find(filter).select("title description dateOfPublishing category pdfUrl pdfPublicId isPublished createdAt").sort({ dateOfPublishing: -1 }).lean();
    return NextResponse.json(new ApiResponse(200, materials));
  } catch (error) { console.error("Study material list failed", error); return jsonError(500, "Unable to fetch study materials"); }
}

export async function POST(request) {
  const originError = requireSameOrigin(request); if (originError) return originError;
  const { response } = await requireAdmin(request); if (response) return response;
  try { const parsed = studyMaterialCreateSchema.safeParse(await request.json()); if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message || "Invalid study material"); await connectToDB(); const material = await StudyMaterial.create(parsed.data); invalidateKnowledgeHub(); return NextResponse.json(new ApiResponse(201, material, "Resource published"), { status: 201 }); } catch (error) { console.error("Study material create failed", error); return jsonError(500, "Unable to create study material"); }
}
