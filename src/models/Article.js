import mongoose from "mongoose";

const ArticleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  searchTitle: { type: String, index: true },
  slug: { type: String, unique: true, required: true, trim: true, index: true },
  author: { type: String, required: true, trim: true, maxlength: 120 },
  dateOfPublishing: { type: Date, required: true, index: true },
  category: { type: String, required: true, trim: true, maxlength: 80, index: true },
  excerpt: { type: String, required: true, maxlength: 1_000 },
  content: { type: String, required: true, maxlength: 100_000 },
  thumbnail: { type: String, required: true, maxlength: 2_048 },
  thumbnailPublicId: { type: String, default: "", maxlength: 500 },
  isPublished: { type: Boolean, default: true, index: true },
}, { timestamps: true });

ArticleSchema.pre("validate", function setSearchTitle() { if (this.isModified("title") && this.title) this.searchTitle = this.title.toLocaleLowerCase("en-US"); });
ArticleSchema.index({ isPublished: 1, dateOfPublishing: -1 });
ArticleSchema.index({ title: "text", author: "text", excerpt: "text", category: "text", content: "text" }, { weights: { title: 5, author: 4, category: 3, excerpt: 2, content: 1 } });

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "articles_test" : "articles";
export default mongoose.models.Article || mongoose.model("Article", ArticleSchema, collectionName);
