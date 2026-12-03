import BlogsClient from "./BlogsClient";
import { SEO_CONFIG } from "@/lib/seo-config";
import JsonLd from "@/components/JsonLd";
import { canonicalize } from "@/utils/canonical";
import { getWebPageSchema, getBreadcrumbSchema, getOrganizationSchema } from "@/utils/schema";
import { getPublishedBlogs } from "@/lib/blogCache";

export const revalidate = 3600;

export const metadata = {
  title: "IPR Blogs & Legal Updates | Arshiv Legal",
  description: "Practical tips, industry trends, and everyday guidance on protecting your innovations. Read our latest blogs on Intellectual Property Rights, patents, and trademarks.",
  alternates: { canonical: canonicalize("/blogs") },
  keywords: ["IPR blogs India", "patent law updates", "trademark protection tips", "copyright law guidance", "intellectual property news", "Arshiv legal blogs"],
  openGraph: {
    title: "IPR Blogs & Legal Updates | Arshiv Legal",
    description: "Practical tips, industry trends, and everyday guidance on protecting your innovations. Read our latest blogs on Intellectual Property Rights, patents, and trademarks.",
    url: canonicalize("/blogs"),
    siteName: SEO_CONFIG.siteName,
    locale: "en_IN",
    type: "website",
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Arshiv Legal – IPR Blogs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "IPR Blogs & Legal Updates | Arshiv Legal",
    description: "Read the latest updates and practical tips on protecting your Intellectual Property Rights.",
    images: ["/og-default.jpg"],
  },
};

export default async function BlogsPage() {
  const blogs = await getPublishedBlogs();
  const initialData = blogs.map((blog) => ({
    id: blog.id,
    tags: blog.tags.length > 0 ? blog.tags : [blog.category],
    title: blog.title,
    description: blog.description,
    meta: `${blog.category} • ${blog.duration} min read`,
    image: blog.thumbnail || "/images/default-blog.webp",
    href: `/blogs/${blog.slug}`,
  }));

  const pageSchema = getWebPageSchema({
    title: metadata.title,
    description: metadata.description,
    url: canonicalize("/blogs"),
    type: "CollectionPage",
  });
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: canonicalize("/") },
    { name: "Blogs", url: canonicalize("/blogs") },
  ]);

  return (
    <>
      <JsonLd data={[pageSchema, breadcrumbSchema, getOrganizationSchema()]} />
      <BlogsClient initialData={initialData} />
    </>
  );
}
