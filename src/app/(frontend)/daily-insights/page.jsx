import DailyInsightsClient from "./DailyInsightsClient";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema, getPersonSchema } from "@/utils/schema";
import { getPublishedDailyInsights } from "@/lib/dailyContentCache";

export const revalidate = 300;

export const metadata = {
  title: "Daily IPR Insights & Legal Videos | Arshiv Legal",
  description: "Watch daily video insights and quick legal updates on Intellectual Property Rights (IPR), trademark registration, patents, and copyright law for innovators and startups.",
  alternates: { canonical: canonicalize("/daily-insights") },
  keywords: ["daily IPR insights", "intellectual property videos", "trademark registration advice", "patent tips for startups", "copyright law updates", "Arshiv legal videos", "Aryan Pandey legal insights"],
  openGraph: { title: "Daily IPR Insights & Legal Videos | Arshiv Legal", description: "Stay ahead of the curve with daily, easy-to-digest legal insights and video updates on protecting your creative and technical assets.", url: canonicalize("/daily-insights"), siteName: SEO_CONFIG.siteName, locale: "en_IN", type: "website", images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – Daily IPR Insights" }] },
  twitter: { card: "summary_large_image", title: "Daily IPR Insights & Legal Videos | Arshiv Legal", description: "Watch daily video insights on Intellectual Property, trademark registration, and legal advice for startups.", images: ["/og-default.jpg"] },
};

export default async function DailyInsightsPage() {
  const insights = await getPublishedDailyInsights();
  const initialData = insights.map((insight) => ({ id: insight.id, tags: [insight.platform || "Insight"], title: insight.title, description: insight.description, image: insight.thumbnail || "/images/default-daily.webp", href: insight.externalLink, isExternal: true }));
  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/daily-insights"), type: "CollectionPage" });
  const breadcrumbSchema = getBreadcrumbSchema([{ name: "Home", url: canonicalize("/") }, { name: "Daily Insights", url: canonicalize("/daily-insights") }]);
  const personSchema = getPersonSchema({ name: "Aryan Pandey", jobTitle: "Principal Legal Professional & Founder", image: `${SEO_CONFIG.siteUrl}/Images/AboutFounder.webp`, url: canonicalize("/daily-insights"), description: "Aryan Pandey shares daily insights and expert breakdowns on Intellectual Property Rights (IPR) to educate innovators and researchers.", sameAs: [SEO_CONFIG.social?.LinkedIn].filter(Boolean) });
  return <><JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema(), personSchema]} /><DailyInsightsClient initialData={initialData} /></>;
}
