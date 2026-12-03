import { sanitizeRichHtml } from "@/lib/richText";

export default function ArticleRichText({ html }) {
  return <section className="max-w-3xl mx-auto w-full block"><div className="rich-text-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(html) }} /></section>;
}
