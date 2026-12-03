import { notFound } from "next/navigation";
import CaseStudyContentClient from "./CaseStudyContentClient";
import CaseStudyRichText from "./CaseStudyRichText";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedCaseStudy, getPublishedCaseStudySlugs } from "@/lib/caseStudyCache";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const caseStudies = await getPublishedCaseStudySlugs();
  return caseStudies.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const caseStudy = await getPublishedCaseStudy(slug);
  if (!caseStudy) return { title: "Case Study Not Found" };

  const caseUrl = canonicalize(`/case-studies/${caseStudy.slug}`);
  return {
    title: `${caseStudy.title} | IPR Case Study | ${SEO_CONFIG.siteName}`,
    description: caseStudy.overview,
    alternates: { canonical: caseUrl },
    keywords: [caseStudy.category || "Intellectual Property", caseStudy.court || "Indian Courts", "IPR landmark judgment", "patent case study India", "trademark infringement ruling", "Arshiv Legal case analysis"],
    openGraph: {
      title: `${caseStudy.title} | IPR Case Study`, description: caseStudy.overview, url: caseUrl,
      siteName: SEO_CONFIG.siteName, type: "article", publishedTime: caseStudy.dateOfJudgment || caseStudy.createdAt,
      images: [{ url: caseStudy.heroImage || "/og-default.jpg", width: 1200, height: 630, alt: caseStudy.title }],
    },
    twitter: { card: "summary_large_image", title: caseStudy.title, description: caseStudy.overview, images: [caseStudy.heroImage || "/og-default.jpg"] },
  };
}

export default async function CaseStudyReaderPage({ params }) {
  const { slug } = await params;
  const caseStudy = await getPublishedCaseStudy(slug);
  if (!caseStudy) notFound();

  const date = new Date(caseStudy.dateOfJudgment || caseStudy.createdAt);
  const formattedDate = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const caseUrl = canonicalize(`/case-studies/${caseStudy.slug}`);
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": caseUrl },
    headline: caseStudy.title,
    description: caseStudy.overview,
    image: caseStudy.heroImage || `${SEO_CONFIG.siteUrl}/og-default.jpg`,
    author: { "@type": "Organization", name: SEO_CONFIG.siteName, url: SEO_CONFIG.siteUrl },
    publisher: getOrganizationSchema(),
    datePublished: date.toISOString(),
    dateModified: new Date(caseStudy.updatedAt || caseStudy.createdAt).toISOString(),
  };
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: canonicalize("/") },
    { name: "Case Studies", url: canonicalize("/case-studies") },
    { name: caseStudy.title, url: caseUrl },
  ]);
  const { content, ...clientCaseStudy } = caseStudy;

  return (
    <>
      <JsonLd data={[articleSchema, breadcrumbSchema]} />
      <CaseStudyContentClient caseStudy={clientCaseStudy} formattedDate={formattedDate}>
        <CaseStudyRichText html={content} />
      </CaseStudyContentClient>
    </>
  );
}
