import KnowledgeHubClient from "./KnowledgeHubClient";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedStudyMaterials } from "@/lib/studyMaterialCache";

export const revalidate = 3600;

export const metadata = {
  title: "IPR Knowledge Hub & Downloadable PDFs | Arshiv Legal",
  description: "Download free PDFs, study materials, and comprehensive guides on Intellectual Property Rights (IPR), patent filings, trademark registration, and copyright law.",
  alternates: { canonical: canonicalize("/knowledge-hub") },
  keywords: ["IPR study material PDF", "download patent guides", "trademark registration resources", "copyright law PDFs", "Intellectual property knowledge hub", "IP law downloadable guides", "Arshiv legal resources"],
  openGraph: { title: "IPR Knowledge Hub & Downloadable PDFs | Arshiv Legal", description: "Access comprehensive study materials and downloadable PDF guides on Intellectual Property Rights, trademarks, patents, and copyrights.", url: canonicalize("/knowledge-hub"), siteName: SEO_CONFIG.siteName, locale: "en_IN", type: "website", images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – IPR Knowledge Hub" }] },
  twitter: { card: "summary_large_image", title: "IPR Knowledge Hub & Downloadable PDFs | Arshiv Legal", description: "Download free PDFs and study materials on Intellectual Property law, trademarks, patents, and copyrights.", images: ["/og-default.jpg"] },
};

export default async function KnowledgeHubPage() {
  const materials = await getPublishedStudyMaterials();
  const initialData = materials.map((material) => {
    const date = new Date(material.dateOfPublishing || material.createdAt);
    return { id: material.id, tags: [material.category || "General"], date: date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), title: material.title, description: material.description, buttonText: "View PDF", pdfUrl: material.pdfUrl, isPdf: true };
  });
  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/knowledge-hub"), type: "CollectionPage" });
  const breadcrumbSchema = getBreadcrumbSchema([{ name: "Home", url: canonicalize("/") }, { name: "Knowledge Hub", url: canonicalize("/knowledge-hub") }]);
  return <><JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema()]} /><KnowledgeHubClient initialData={initialData} /></>;
}
