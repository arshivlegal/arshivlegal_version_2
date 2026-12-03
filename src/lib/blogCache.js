import { unstable_cache } from "next/cache";
import connectToDB from "@/lib/dbConnect";
import Blog from "@/models/Blog";
import { sanitizeRichHtml } from "@/lib/richText";

const CACHE_NAMESPACE = process.env.USE_TEST_COLLECTIONS === "true" ? "test" : "live";
const LIST_TAG = `${CACHE_NAMESPACE}:blogs`;
const REVALIDATE_SECONDS = 60 * 60;

function readTimeFromHtml(content) {
  const text = (content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.ceil(text.split(" ").filter(Boolean).length / 200));
}

function serializeBlog(blog, { includeContent = false } = {}) {
  if (!blog) return null;

  const result = {
    id: blog._id.toString(),
    slug: blog.slug,
    title: blog.title,
    thumbnail: blog.thumbnail || "",
    description: blog.description || "",
    category: blog.category || "General",
    tags: Array.isArray(blog.tags) ? blog.tags : [],
    duration: Number.isFinite(blog.duration) && blog.duration > 0 ? blog.duration : 1,
    createdAt: blog.createdAt?.toISOString?.() ?? null,
    updatedAt: blog.updatedAt?.toISOString?.() ?? null,
  };

  if (includeContent) {
    const content = sanitizeRichHtml(blog.content);
    result.content = content;
    result.duration = Number.isFinite(blog.duration) && blog.duration > 0 ? blog.duration : readTimeFromHtml(content);
  }

  return result;
}

export const getPublishedBlogs = unstable_cache(
  async () => {
    await connectToDB();
    const blogs = await Blog.find({ isPublished: true })
      .select("title slug thumbnail description category tags duration createdAt updatedAt")
      .sort({ createdAt: -1 })
      .lean();
    return blogs.map((blog) => serializeBlog(blog));
  },
  [`${CACHE_NAMESPACE}:published-blogs`],
  { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
);

export async function getPublishedBlog(identifier) {
  return unstable_cache(
    async () => {
      await connectToDB();
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);
      const lookup = isObjectId
        ? { isPublished: true, $or: [{ slug: identifier }, { _id: identifier }] }
        : { isPublished: true, slug: identifier };
      const blog = await Blog.findOne(lookup)
        .select("title slug content thumbnail description category tags duration createdAt updatedAt")
        .lean();
      return serializeBlog(blog, { includeContent: true });
    },
    [`${CACHE_NAMESPACE}:published-blog`, identifier],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG, `${CACHE_NAMESPACE}:blog:${identifier}`] }
  )();
}

export async function getPublishedBlogSlugs() {
  return unstable_cache(
    async () => {
      await connectToDB();
      return Blog.find({ isPublished: true }).select("slug -_id").lean();
    },
    [`${CACHE_NAMESPACE}:published-blog-slugs`],
    { revalidate: REVALIDATE_SECONDS, tags: [LIST_TAG] }
  )();
}

export const BLOG_CACHE_TAG = LIST_TAG;
