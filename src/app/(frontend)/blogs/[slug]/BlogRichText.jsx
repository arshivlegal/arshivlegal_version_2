import { sanitizeRichHtml } from "@/lib/richText";

export default function BlogRichText({ html }) {
  return (
    <section
      className="rich-text-content animate-fadeIn py-s24"
      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(html) }}
    />
  );
}
