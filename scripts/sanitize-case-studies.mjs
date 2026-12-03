import mongoose from "mongoose";
import sanitizeHtml from "sanitize-html";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");

const options = {
  allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "hr", "a", "table", "thead", "tbody", "tr", "th", "td", "pre", "code", "img"],
  allowedAttributes: { a: ["href", "title", "target", "rel"], img: ["src", "alt", "title", "width", "height"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"] },
  allowedSchemes: ["https", "mailto"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  nonTextTags: ["style", "script", "textarea", "option", "xmp", "noscript", "iframe", "object", "embed", "svg", "math"],
  enforceHtmlBoundary: true,
  nestingLimit: 12,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }, true) },
};

await mongoose.connect(process.env.MONGODB_URI, { dbName: "arshivLegal" });
const collection = mongoose.connection.collection("casestudies");
let changed = 0;
const cursor = collection.find({}, { projection: { _id: 1, content: 1 } });
for await (const item of cursor) {
  const content = sanitizeHtml(typeof item.content === "string" ? item.content : "", options).trim();
  if (content !== item.content) {
    await collection.updateOne({ _id: item._id }, { $set: { content, updatedAt: new Date() } });
    changed += 1;
  }
}
console.log(`Sanitised ${changed} case study record(s).`);
await mongoose.disconnect();
