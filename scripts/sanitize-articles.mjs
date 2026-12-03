import mongoose from "mongoose";
import sanitizeHtml from "sanitize-html";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) throw new Error("MONGODB_URI must be set before running this script.");

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "articles_test" : "articles";

function sanitizeRichHtml(html) {
  return sanitizeHtml(String(html || ""), {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "del", "blockquote", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "a", "img", "table", "thead", "tbody", "tr", "th", "td", "hr", "span"],
    allowedAttributes: {
      a: ["href", "target", "rel", "title"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }, true),
    },
  }).trim();
}

await mongoose.connect(mongoUri, { dbName: "arshivLegal" });
try {
  const collection = mongoose.connection.collection(collectionName);
  const cursor = collection.find({}, { projection: { content: 1 } });
  const operations = [];
  for await (const article of cursor) {
    const content = sanitizeRichHtml(article.content);
    if (content !== String(article.content || "")) {
      operations.push({ updateOne: { filter: { _id: article._id }, update: { $set: { content } } } });
    }
    if (operations.length === 500) {
      await collection.bulkWrite(operations);
      operations.length = 0;
    }
  }
  if (operations.length) await collection.bulkWrite(operations);
  console.log(`Article HTML sanitization completed for ${collectionName}.`);
} finally {
  await mongoose.disconnect();
}
