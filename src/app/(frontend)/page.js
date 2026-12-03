import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getWebsiteSchema, getOrganizationSchema, getPersonSchema } from "@/utils/schema";
import { getHomeData } from "@/lib/homeFetchers";
import HeroSection from "@/Sections/Home/HeroSectin";
import CaseStudySection from "@/Sections/Home/CaseStudySection";
import StudyMaterialSection from "@/Sections/Home/StudyMaterialSection";
import BlogSection from "@/Sections/Home/BlogSection";
import ArticleSection from "@/Sections/Home/ArticleSection";
import DailyLegalContentSection from "@/Sections/Home/DailyLegalContentSection";
import FounderVision from "@/components/FounderVision";
import FAQSection from "@/components/FAQSection";

export const revalidate = 3600;

export const metadata = {
  title: "Arshiv Legal | Intellectual Property Rights (IPR) Experts",
  description: "Arshiv Legal is a premier Intellectual Property Rights (IPR) knowledge platform. We provide expert legal guidance, case studies, and resources on patents, trademarks, and copyrights for innovators, researchers, and students.",
  alternates: { canonical: canonicalize("/") },
  keywords: ["Arshiv Legal", "Intellectual Property Rights", "IPR experts Kanpur", "Patent registration guidance", "Trademark protection", "Copyright law education", "Legal resources for researchers", "IP law firm"],
  openGraph: { title: "Arshiv Legal | Intellectual Property Rights (IPR) Experts", description: "Arshiv Legal empowers researchers, students, and innovators with structured, reliable guidance on Patents, Trademarks, and Copyrights.", url: canonicalize("/"), siteName: SEO_CONFIG.siteName, locale: "en_IN", type: "website", images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – IPR & Patent Experts" }] },
  twitter: { card: "summary_large_image", title: "Arshiv Legal | Intellectual Property Rights (IPR) Experts", description: "Arshiv Legal empowers researchers, students, and innovators with structured, reliable guidance on Patents, Trademarks, and Copyrights.", images: ["/og-default.jpg"] },
};

export default async function Page() {
  const [homeData] = await Promise.all([getHomeData()]);
  const pageSchema = getWebPageSchema({ title: metadata.title, description: metadata.description, url: canonicalize("/") });
  const personSchema = getPersonSchema({ name: "Aryan Pandey", jobTitle: "Principal Legal Professional & Founder", image: `${SEO_CONFIG.siteUrl}/Images/AboutFounder.webp`, url: canonicalize("/"), description: "Aryan Pandey is the founder of Arshiv Legal, dedicated to providing structured Intellectual Property Rights (IPR) guidance for students, researchers, and innovators.", sameAs: [SEO_CONFIG.social.LinkedIn].filter(Boolean) });
  return <><JsonLd data={[pageSchema, getWebsiteSchema(), getOrganizationSchema(), personSchema].filter(Boolean)} /><main role="main" className="w-full space-y-[8px]"><HeroSection searchSuggestions={homeData.searchData} /><CaseStudySection items={homeData.latestCaseStudies.length ? homeData.latestCaseStudies : undefined} /><StudyMaterialSection items={homeData.latestStudyMaterials.length ? homeData.latestStudyMaterials : undefined} /><BlogSection items={homeData.latestBlogs.length ? homeData.latestBlogs : undefined} /><ArticleSection items={homeData.latestArticles.length ? homeData.latestArticles : undefined} /><DailyLegalContentSection items={homeData.latestDailyContent.length ? homeData.latestDailyContent : undefined} /><FounderVision /><FAQSection /></main></>;
}
