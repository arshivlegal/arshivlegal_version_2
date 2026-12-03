import { unstable_cache } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import StudyMaterial from "@/models/StudyMaterial";

const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const LIST_TAG = `${CACHE_NAMESPACE}:study-materials`;

function serializeMaterial(material) {
  return {
    id: material._id.toString(),
    title: material.title,
    description: material.description,
    dateOfPublishing: material.dateOfPublishing?.toISOString?.() ?? null,
    category: material.category,
    pdfUrl: material.pdfUrl,
    createdAt: material.createdAt?.toISOString?.() ?? null,
  };
}

export const getPublishedStudyMaterials = unstable_cache(
  async () => {
    await connectToDB();
    const materials = await StudyMaterial.find({ isPublished: true })
      .select("title description dateOfPublishing category pdfUrl createdAt")
      .sort({ dateOfPublishing: -1 })
      .lean();
    return materials.map(serializeMaterial);
  },
  [`${CACHE_NAMESPACE}:published-study-materials`],
  { revalidate: 60 * 60, tags: [LIST_TAG] }
);

export const STUDY_MATERIAL_CACHE_TAG = LIST_TAG;
