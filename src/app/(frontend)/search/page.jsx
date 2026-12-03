import SearchClient from "./SearchClient";
import { getGlobalSearchResults } from "@/lib/globalSearch";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Search IPR Resources & Legal Content | Arshiv Legal",
  description: "Search across our entire database of Intellectual Property Rights (IPR) case studies, articles, blogs, and PDF study materials.",
  robots: { index: false, follow: false },
  alternates: { canonical: canonicalize("/search") },
  openGraph: { title: "Search IPR Resources & Legal Content | Arshiv Legal", description: "Find expertly curated resources, case studies, and articles on patents, trademarks, and copyright law.", url: canonicalize("/search"), siteName: SEO_CONFIG.siteName, locale: "en_IN", type: "website", images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – Search IPR Database" }] },
};

export default async function GlobalSearchPage({ searchParams }) {
  const params = await searchParams;
  const rawQuery = typeof params?.q === "string" ? params.q : "";
  const { query, results } = await getGlobalSearchResults(rawQuery);
  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/search"), type: "SearchResultsPage" });
  const breadcrumbSchema = getBreadcrumbSchema([{ name: "Home", url: canonicalize("/") }, { name: "Search", url: canonicalize("/search") }]);
  return <><JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema()]} /><SearchClient query={query} results={results} /></>;
}
