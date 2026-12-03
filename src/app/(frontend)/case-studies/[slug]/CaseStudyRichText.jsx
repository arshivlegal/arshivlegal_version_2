import { sanitizeRichHtml } from "@/lib/richText";

export default function CaseStudyRichText({ html }) {
  // This is a server component: markup is sanitised immediately before it reaches the HTML sink.
  return <section className="rich-text-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(html) }} />;
}
