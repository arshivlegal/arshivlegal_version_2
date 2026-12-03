import CaseStudiesClient from "./CaseStudiesClient";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedCaseStudies } from "@/lib/caseStudyCache";

export const revalidate = 3600;

export const metadata = {
  title: "IPR Case Studies & Landmark Judgments | Arshiv Legal",
  description: "Explore landmark Intellectual Property Rights (IPR) case studies. Read expert analyses on patent rulings, trademark disputes, and copyright infringement judgments.",
  alternates: { canonical: canonicalize("/case-studies") },
  keywords: ["IPR case studies", "patent judgments India", "trademark dispute cases", "copyright infringement rulings", "intellectual property case laws", "landmark IP judgments", "Arshiv Legal cases"],
  openGraph: {
    title: "IPR Case Studies & Landmark Judgments | Arshiv Legal",
    description: "Explore landmark Intellectual Property Rights (IPR) case studies. Read expert analyses on patent rulings, trademark disputes, and copyright infringement judgments.",
    url: canonicalize("/case-studies"),
    siteName: SEO_CONFIG.siteName,
    locale: "en_IN",
    type: "website",
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – IPR Case Studies" }],
  },
  twitter: { card: "summary_large_image", title: "IPR Case Studies & Landmark Judgments | Arshiv Legal", description: "Dive into comprehensive analyses of landmark Intellectual Property case studies and rulings.", images: ["/og-default.jpg"] },
};

export default async function CaseStudiesPage() {
  const cases = await getPublishedCaseStudies();
  const initialData = cases.map((caseStudy) => ({
    id: caseStudy.id,
    tags: [caseStudy.category],
    title: caseStudy.title,
    description: caseStudy.overview,
    meta: `${caseStudy.category || "IP Law"} • ${caseStudy.court || "Court"}`,
    image: caseStudy.heroImage || "/images/default-case.webp",
    href: `/case-studies/${caseStudy.slug}`,
  }));

  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/case-studies"), type: "CollectionPage" });
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: canonicalize("/") },
    { name: "Case Studies", url: canonicalize("/case-studies") },
  ]);

  return (
    <>
      <JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema()]} />
      <CaseStudiesClient initialData={initialData} />
    </>
  );
}
