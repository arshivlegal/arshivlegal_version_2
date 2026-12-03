import dbConnect from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import CaseStudy from "@/models/CaseStudy";
import DailyContent from "@/models/DailyContent";
import Article from "@/models/Article";
import StudyMaterial from "@/models/StudyMaterial";

const PER_TYPE_LIMIT = 8;

export function normalizeSearchQuery(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

function safeContainsQuery(query, fields) {
  // Preserve the previous client-side `includes()` behavior without allowing the
  // visitor to supply regex operators or an unbounded expensive expression.
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const expression = new RegExp(escaped, "i");
  return { isPublished: true, $or: fields.map((field) => ({ [field]: expression })) };
}

function mapBlog(blog) {
  return { id: `blog:${blog._id}`, type: "Blog", title: blog.title, description: blog.description || "", image: blog.thumbnail || "/images/default-blog.webp", href: `/blogs/${blog.slug}` };
}
function mapCaseStudy(caseStudy) {
  return { id: `case-study:${caseStudy._id}`, type: "Case Study", title: caseStudy.title, description: caseStudy.overview || "", image: caseStudy.heroImage || "/images/default-case.webp", href: `/case-studies/${caseStudy.slug}` };
}
function mapArticle(article) {
  return { id: `article:${article._id}`, type: "Article", title: article.title, description: article.excerpt || "", image: article.thumbnail || "/images/default-article.webp", href: `/articles/${article.slug}` };
}
function mapDailyInsight(insight) {
  return { id: `daily-insight:${insight._id}`, type: "Daily Insight", title: insight.title, description: insight.description || "", image: insight.thumbnail || "/images/default-daily.webp", href: insight.externalLink, isExternal: true };
}
function mapStudyMaterial(material) {
  return { id: `study-material:${material._id}`, type: "Knowledge Hub", title: material.title, description: material.description || "", image: null, href: "/knowledge-hub" };
}

export async function getGlobalSearchResults(rawQuery) {
  const query = normalizeSearchQuery(rawQuery);
  if (!query) return { query: "", results: [] };

  await dbConnect();
  const [blogs, caseStudies, articles, dailyInsights, materials] = await Promise.all([
    Blog.find(safeContainsQuery(query, ["title", "description", "tags", "category"])).select("title slug description thumbnail").sort({ createdAt: -1 }).limit(PER_TYPE_LIMIT).lean(),
    CaseStudy.find(safeContainsQuery(query, ["title", "overview", "category", "court"])).select("title slug overview heroImage").sort({ dateOfJudgment: -1 }).limit(PER_TYPE_LIMIT).lean(),
    Article.find(safeContainsQuery(query, ["title", "excerpt", "author", "category"])).select("title slug excerpt thumbnail").sort({ dateOfPublishing: -1 }).limit(PER_TYPE_LIMIT).lean(),
    DailyContent.find(safeContainsQuery(query, ["title", "description", "platform"])).select("title description externalLink thumbnail").sort({ createdAt: -1 }).limit(PER_TYPE_LIMIT).lean(),
    StudyMaterial.find(safeContainsQuery(query, ["title", "description", "category"])).select("title description").sort({ dateOfPublishing: -1 }).limit(PER_TYPE_LIMIT).lean(),
  ]);

  return {
    query,
    results: [
      ...blogs.map(mapBlog),
      ...caseStudies.map(mapCaseStudy),
      ...articles.map(mapArticle),
      ...dailyInsights.map(mapDailyInsight),
      ...materials.map(mapStudyMaterial),
    ],
  };
}
