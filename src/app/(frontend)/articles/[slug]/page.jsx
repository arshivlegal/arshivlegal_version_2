import { notFound } from "next/navigation";
import ArticleContentClient from "./ArticleContentClient";
import ArticleRichText from "./ArticleRichText";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedArticle, getPublishedArticleSlugs } from "@/lib/articleCache";

export const revalidate = 3600;
export const dynamicParams = true;

function calculateReadTime(content) {
  const text = String(content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.ceil(text.split(" ").filter(Boolean).length / 200));
}

export async function generateStaticParams() {
  const articles = await getPublishedArticleSlugs();
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return { title: "Article Not Found" };
  const articleUrl = canonicalize(`/articles/${article.slug}`);
  return {
    title: `${article.title} | ${SEO_CONFIG.siteName}`,
    description: article.excerpt,
    alternates: { canonical: articleUrl },
    keywords: [article.category, "Intellectual Property Rights", "IPR law India", "Arshiv Legal articles", article.author].filter(Boolean),
    openGraph: { title: article.title, description: article.excerpt, url: articleUrl, siteName: SEO_CONFIG.siteName, type: "article", publishedTime: article.dateOfPublishing || article.createdAt, modifiedTime: article.updatedAt || article.createdAt, authors: article.author ? [article.author] : [], images: [{ url: article.thumbnail || "/og-default.jpg", width: 1200, height: 630, alt: article.title }] },
    twitter: { card: "summary_large_image", title: article.title, description: article.excerpt, images: [article.thumbnail || "/og-default.jpg"] },
  };
}

export default async function ArticleReaderPage({ params }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  const articleUrl = canonicalize(`/articles/${article.slug}`);
  const publishedAt = new Date(article.dateOfPublishing || article.createdAt);
  const formattedDate = publishedAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const articleSchema = {
    "@context": "https://schema.org", "@type": "Article", mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl }, headline: article.title, description: article.excerpt, image: article.thumbnail || `${SEO_CONFIG.siteUrl}/og-default.jpg`, author: { "@type": "Person", name: article.author, url: SEO_CONFIG.siteUrl }, publisher: getOrganizationSchema(), datePublished: publishedAt.toISOString(), dateModified: new Date(article.updatedAt || article.createdAt).toISOString(),
  };
  const breadcrumbSchema = getBreadcrumbSchema([{ name: "Home", url: canonicalize("/") }, { name: "Articles", url: canonicalize("/articles") }, { name: article.title, url: articleUrl }]);
  const { content, ...clientArticle } = article;
  return <><JsonLd data={[articleSchema, breadcrumbSchema]} /><ArticleContentClient article={clientArticle} formattedDate={formattedDate} readTime={calculateReadTime(content)}><ArticleRichText html={content} /></ArticleContentClient></>;
}
