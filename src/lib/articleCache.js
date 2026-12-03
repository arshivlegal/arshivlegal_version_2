import { unstable_cache } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import Article from "@/models/Article";
import { sanitizeRichHtml } from "@/lib/richText";

const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const LIST_TAG = `${CACHE_NAMESPACE}:articles`;
const REVALIDATE_SECONDS = 60 * 60;

function serializeArticle(article, { includeContent = false } = {}) {
  if (!article) return null;
  const result = {
    id: article._id.toString(),
    slug: article.slug,
    title: article.title,
    author: article.author,
    dateOfPublishing: article.dateOfPublishing?.toISOString?.() ?? null,
    category: article.category,
    excerpt: article.excerpt,
    thumbnail: article.thumbnail,
    createdAt: article.createdAt?.toISOString?.() ?? null,
    updatedAt: article.updatedAt?.toISOString?.() ?? null,
  };
  if (includeContent) result.content = sanitizeRichHtml(article.content);
  return result;
}

export const getPublishedArticles = unstable_cache(
  async () => {
    await connectToDB();
    const articles = await Article.find({ isPublished: true })
      .select("title slug author dateOfPublishing category excerpt thumbnail createdAt updatedAt")
      .sort({ dateOfPublishing: -1 })
      .lean();
    return articles.map((article) => serializeArticle(article));
  },
  [`${CACHE_NAMESPACE}:published-articles`],
  { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
);

export async function getPublishedArticle(identifier) {
  return unstable_cache(
    async () => {
      await connectToDB();
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);
      const filter = isObjectId
        ? { isPublished: true, $or: [{ slug: identifier }, { _id: identifier }] }
        : { isPublished: true, slug: identifier };
      const article = await Article.findOne(filter)
        .select("title slug author dateOfPublishing category excerpt content thumbnail createdAt updatedAt")
        .lean();
      return serializeArticle(article, { includeContent: true });
    },
    [`${CACHE_NAMESPACE}:published-article`, identifier],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG, `${CACHE_NAMESPACE}:article:${identifier}`] }
  )();
}

export async function getPublishedArticleSlugs() {
  return unstable_cache(
    async () => {
      await connectToDB();
      return Article.find({ isPublished: true }).select("slug -_id").lean();
    },
    [`${CACHE_NAMESPACE}:published-article-slugs`],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
  )();
}

export const ARTICLE_CACHE_TAG = LIST_TAG;
