import { unstable_cache } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import DailyContent from "@/models/DailyContent";

const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const LIST_TAG = `${CACHE_NAMESPACE}:daily-insights`;
const REVALIDATE_SECONDS = 5 * 60;

function serializeInsight(insight) {
  return {
    id: insight._id.toString(),
    title: insight.title,
    platform: insight.platform,
    description: insight.description,
    externalLink: insight.externalLink,
    thumbnail: insight.thumbnail,
    createdAt: insight.createdAt?.toISOString?.() ?? null,
  };
}

export const getPublishedDailyInsights = unstable_cache(
  async () => {
    await connectToDB();
    const insights = await DailyContent.find({ isPublished: true })
      .select("title platform description externalLink thumbnail createdAt")
      .sort({ createdAt: -1 })
      .lean();
    return insights.map(serializeInsight);
  },
  [`${CACHE_NAMESPACE}:published-daily-insights`],
  { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
);

export const DAILY_INSIGHT_CACHE_TAG = LIST_TAG;
