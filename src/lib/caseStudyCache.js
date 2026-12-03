import { unstable_cache } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import CaseStudy from "@/models/CaseStudy";
import { sanitizeRichHtml } from "@/lib/richText";

// Keep test-mode data cache completely separate from the real site's cache.
const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const LIST_TAG = `${CACHE_NAMESPACE}:case-studies`;
const REVALIDATE_SECONDS = 60 * 60;

function serializeCaseStudy(caseStudy) {
  if (!caseStudy) return null;
  return {
    id: caseStudy._id.toString(),
    slug: caseStudy.slug,
    title: caseStudy.title,
    court: caseStudy.court,
    dateOfJudgment: caseStudy.dateOfJudgment?.toISOString?.() ?? null,
    overview: caseStudy.overview,
    category: caseStudy.category,
    heroImage: caseStudy.heroImage,
    content: sanitizeRichHtml(caseStudy.content),
    keyTakeaway: caseStudy.keyTakeaway,
    createdAt: caseStudy.createdAt?.toISOString?.() ?? null,
    updatedAt: caseStudy.updatedAt?.toISOString?.() ?? null,
  };
}

export const getPublishedCaseStudies = unstable_cache(
  async () => {
    await connectToDB();
    const cases = await CaseStudy.find({ isPublished: true })
      .select("title slug court dateOfJudgment overview category heroImage content keyTakeaway createdAt updatedAt")
      .sort({ dateOfJudgment: -1 })
      .lean();
    return cases.map(serializeCaseStudy);
  },
  [`${CACHE_NAMESPACE}:published-case-studies`],
  { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
);

export async function getPublishedCaseStudy(slug) {
  return unstable_cache(
    async () => {
      await connectToDB();
      const caseStudy = await CaseStudy.findOne({ slug, isPublished: true })
        .select("title slug court dateOfJudgment overview category heroImage content keyTakeaway createdAt updatedAt")
        .lean();
      return serializeCaseStudy(caseStudy);
    },
    [`${CACHE_NAMESPACE}:published-case-study`, slug],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG, `${CACHE_NAMESPACE}:case-study:${slug}`] }
  )();
}

export async function getPublishedCaseStudySlugs() {
  return unstable_cache(
    async () => {
      await connectToDB();
      return CaseStudy.find({ isPublished: true }).select("slug -_id").lean();
    },
    [`${CACHE_NAMESPACE}:published-case-study-slugs`],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
  )();
}

export const CASE_STUDY_CACHE_TAG = LIST_TAG;
