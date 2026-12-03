import mongoose from "mongoose";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) throw new Error("MONGODB_URI must be set before running this script.");

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "blogs_test" : "blogs";

function readTimeFromHtml(content) {
  const text = String(content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.ceil(text.split(" ").filter(Boolean).length / 200));
}

await mongoose.connect(mongoUri, { dbName: "arshivLegal" });
try {
  const collection = mongoose.connection.collection(collectionName);
  const cursor = collection.find({ $or: [{ duration: { $exists: false } }, { duration: null }, { duration: { $lt: 1 } }] }, { projection: { content: 1 } });
  const operations = [];
  for await (const blog of cursor) {
    operations.push({ updateOne: { filter: { _id: blog._id }, update: { $set: { duration: readTimeFromHtml(blog.content) } } } });
    if (operations.length === 500) {
      await collection.bulkWrite(operations);
      operations.length = 0;
    }
  }
  if (operations.length) await collection.bulkWrite(operations);
  console.log(`Blog read-time migration completed for ${collectionName}.`);
} finally {
  await mongoose.disconnect();
}
