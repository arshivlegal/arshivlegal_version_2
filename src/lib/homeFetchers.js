import { unstable_cache } from "next/cache";
import dbConnect from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import CaseStudy from "@/models/CaseStudy";
import DailyContent from "@/models/DailyContent";
import Article from "@/models/Article";
import StudyMaterial from "@/models/StudyMaterial";

const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const HOME_TAG = `${CACHE_NAMESPACE}:home`;
const HOME_CACHE_TAGS = [
  HOME_TAG,
  `${CACHE_NAMESPACE}:blogs`,
  `${CACHE_NAMESPACE}:case-studies`,
  `${CACHE_NAMESPACE}:articles`,
  `${CACHE_NAMESPACE}:daily-insights`,
  `${CACHE_NAMESPACE}:study-materials`,
];

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function mapBlog(blog) {
  const tags = Array.isArray(blog.tags) && blog.tags.length ? blog.tags : [blog.category || "General"];
  return { id: blog._id.toString(), type: "Blog", tags: [...tags, "Blog"], title: blog.title, description: blog.description || "", image: blog.thumbnail || "/images/default-blog.webp", href: `/blogs/${blog.slug}`, meta: `${blog.category || "General"} • ${blog.duration || 1} min read` };
}
function mapCaseStudy(caseStudy) {
  return { id: caseStudy._id.toString(), type: "Case Study", tags: [caseStudy.category || "Case Study", "Case Study", caseStudy.court].filter(Boolean), title: caseStudy.title, description: caseStudy.overview || "", image: caseStudy.heroImage || "/images/default-case.webp", href: `/case-studies/${caseStudy.slug}`, meta: `${caseStudy.category || "IP Law"} • ${caseStudy.court || "Court"}` };
}
function mapDailyInsight(insight) {
  return { id: insight._id.toString(), type: "Daily Insight", tags: [insight.platform || "Insight", "Insight", "Video"], title: insight.title, description: insight.description || "", image: insight.thumbnail || "/images/default-daily.webp", href: insight.externalLink, isExternal: true };
}
function mapArticle(article) {
  return { id: article._id.toString(), type: "Article", tags: [article.category || "Article", "Article", article.author].filter(Boolean), title: article.title, description: article.excerpt || "", image: article.thumbnail || "/images/default-article.webp", href: `/articles/${article.slug}`, date: formatDate(article.dateOfPublishing || article.createdAt) };
}
function mapStudyMaterial(material) {
  return { id: material._id.toString(), type: "Knowledge Hub", tags: [material.category || "Resource", "PDF", "Resource"], title: material.title, description: material.description || "", date: formatDate(material.dateOfPublishing || material.createdAt), buttonText: "View PDF", pdfUrl: material.pdfUrl, isPdf: true, href: "/knowledge-hub" };
}

async function loadHomeData() {
  try {
    await dbConnect();
    // Eight records per type are enough for Hero suggestions and cover the three/four cards shown below.
    const [blogs, caseStudies, dailyInsights, articles, materials] = await Promise.all([
      Blog.find({ isPublished: true }).select("title slug description category tags thumbnail duration createdAt").sort({ createdAt: -1 }).limit(8).lean(),
      CaseStudy.find({ isPublished: true }).select("title slug overview category court heroImage dateOfJudgment createdAt").sort({ dateOfJudgment: -1 }).limit(8).lean(),
      DailyContent.find({ isPublished: true }).select("title platform description externalLink thumbnail createdAt").sort({ createdAt: -1 }).limit(8).lean(),
      Article.find({ isPublished: true }).select("title slug author dateOfPublishing category excerpt thumbnail createdAt").sort({ dateOfPublishing: -1 }).limit(8).lean(),
      StudyMaterial.find({ isPublished: true }).select("title description dateOfPublishing category pdfUrl createdAt").sort({ dateOfPublishing: -1 }).limit(8).lean(),
    ]);
    const mappedBlogs = blogs.map(mapBlog);
    const mappedCases = caseStudies.map(mapCaseStudy);
    const mappedDaily = dailyInsights.map(mapDailyInsight);
    const mappedArticles = articles.map(mapArticle);
    const mappedMaterials = materials.map(mapStudyMaterial);
    return {
      latestBlogs: mappedBlogs.slice(0, 3),
      latestCaseStudies: mappedCases.slice(0, 4),
      latestDailyContent: mappedDaily.slice(0, 4),
      latestArticles: mappedArticles.slice(0, 3),
      latestStudyMaterials: mappedMaterials.slice(0, 10),
      searchData: [...mappedBlogs, ...mappedCases, ...mappedDaily, ...mappedArticles, ...mappedMaterials],
    };
  } catch (error) {
    console.error("Homepage data fetch failed", error);
    return { latestBlogs: [], latestCaseStudies: [], latestDailyContent: [], latestArticles: [], latestStudyMaterials: [], searchData: [] };
  }
}

export const getHomeData = unstable_cache(loadHomeData, [`${CACHE_NAMESPACE}:homepage-data`], { revalidate: 60 * 60, tags: HOME_CACHE_TAGS });

// Kept for compatibility with any remaining imports. The home route should call getHomeData once.
export async function getLatestBlogs() { return (await getHomeData()).latestBlogs; }
export async function getLatestCaseStudies() { return (await getHomeData()).latestCaseStudies; }
export async function getLatestDailyContent() { return (await getHomeData()).latestDailyContent; }
export async function getLatestArticles() { return (await getHomeData()).latestArticles; }
export async function getLatestStudyMaterials() { return (await getHomeData()).latestStudyMaterials; }
export async function getGlobalSearchData() { return (await getHomeData()).searchData; }
export const HOME_CACHE_TAG = HOME_TAG;
