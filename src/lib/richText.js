import sanitizeHtml from "sanitize-html";

const RICH_TEXT_OPTIONS = {
  allowedTags: [
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s",
    "ul", "ol", "li", "blockquote", "hr", "a", "table", "thead", "tbody",
    "tr", "th", "td", "pre", "code", "img",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
  },
  allowedSchemes: ["https", "mailto"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  nonTextTags: ["style", "script", "textarea", "option", "xmp", "noscript", "iframe", "object", "embed", "svg", "math"],
  enforceHtmlBoundary: true,
  nestingLimit: 12,
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }, true),
  },
};

export function sanitizeRichHtml(value) {
  return sanitizeHtml(typeof value === "string" ? value : "", RICH_TEXT_OPTIONS).trim();
}

export function hasVisibleRichText(value) {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim().length > 0;
}
