import { notFound } from "next/navigation";
import BlogContentPage from "./BlogContentPage";
import BlogRichText from "./BlogRichText";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedBlog, getPublishedBlogSlugs } from "@/lib/blogCache";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const blogs = await getPublishedBlogSlugs();
  return blogs.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await getPublishedBlog(slug);
  if (!blog) return { title: "Blog Not Found" };

  const blogUrl = canonicalize(`/blogs/${blog.slug}`);
  return {
    title: `${blog.title} | ${SEO_CONFIG.siteName}`,
    description: blog.description,
    alternates: { canonical: blogUrl },
    keywords: [...blog.tags, blog.category, "Intellectual Property Rights", "IPR blog India", "Arshiv Legal updates"],
    openGraph: {
      title: blog.title,
      description: blog.description,
      url: blogUrl,
      siteName: SEO_CONFIG.siteName,
      type: "article",
      publishedTime: blog.createdAt,
      modifiedTime: blog.updatedAt || blog.createdAt,
      images: [{ url: blog.thumbnail || "/og-default.jpg", width: 1200, height: 630, alt: blog.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: blog.title,
      description: blog.description,
      images: [blog.thumbnail || "/og-default.jpg"],
    },
  };
}

export default async function SingleBlogPage({ params }) {
  const { slug } = await params;
  const blog = await getPublishedBlog(slug);
  if (!blog) notFound();

  const blogUrl = canonicalize(`/blogs/${blog.slug}`);
  const publishedAt = new Date(blog.createdAt);
  const formattedDate = publishedAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const blogPostingSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": blogUrl },
    headline: blog.title,
    description: blog.description,
    image: blog.thumbnail || `${SEO_CONFIG.siteUrl}/og-default.jpg`,
    author: { "@type": "Organization", name: SEO_CONFIG.siteName, url: SEO_CONFIG.siteUrl },
    publisher: getOrganizationSchema(),
    datePublished: publishedAt.toISOString(),
    dateModified: new Date(blog.updatedAt || blog.createdAt).toISOString(),
  };
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: canonicalize("/") },
    { name: "Blogs", url: canonicalize("/blogs") },
    { name: blog.title, url: blogUrl },
  ]);
  const { content, ...clientBlog } = blog;

  return (
    <>
      <JsonLd data={[blogPostingSchema, breadcrumbSchema]} />
      <BlogContentPage blog={clientBlog} formattedDate={formattedDate}>
        <BlogRichText html={content} />
      </BlogContentPage>
    </>
  );
}
