import ArticlesClient from "./ArticlesClient";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedArticles } from "@/lib/articleCache";

export const revalidate = 3600;

export const metadata = {
  title: "Articles on IPR, Patents & Trademarks | Arshiv Legal",
  description: "Read in-depth legal articles, scholarly research, and expert insights on Intellectual Property Rights (IPR), patent filings, trademark infringement, and copyright law.",
  alternates: { canonical: canonicalize("/articles") },
  keywords: ["IPR articles", "patent law research", "trademark infringement articles", "intellectual property insights", "copyright law India", "Arshiv legal publications"],
  openGraph: { title: "Articles on IPR, Patents & Trademarks | Arshiv Legal", description: "Read in-depth legal articles, scholarly research, and expert insights on Intellectual Property Rights (IPR), patent filings, trademark infringement, and copyright law.", url: canonicalize("/articles"), siteName: SEO_CONFIG.siteName, locale: "en_IN", type: "website", images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – IPR Articles & Insights" }] },
  twitter: { card: "summary_large_image", title: "Articles on IPR, Patents & Trademarks | Arshiv Legal", description: "Explore comprehensive articles on Intellectual Property Rights, patents, and trademarks by Arshiv Legal.", images: ["/og-default.jpg"] },
};

export default async function ArticlesPage() {
  const articles = await getPublishedArticles();
  const initialData = articles.map((article) => {
    const date = new Date(article.dateOfPublishing || article.createdAt);
    return {
      id: article.id,
      tags: [article.category || "General"],
      title: article.title,
      date: date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      description: article.excerpt,
      image: article.thumbnail || "/images/default-article.webp",
      href: `/articles/${article.slug}`,
    };
  });
  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/articles"), type: "CollectionPage" });
  const breadcrumbSchema = getBreadcrumbSchema([{ name: "Home", url: canonicalize("/") }, { name: "Articles", url: canonicalize("/articles") }]);

  return <><JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema()]} /><ArticlesClient initialData={initialData} /></>;
}
