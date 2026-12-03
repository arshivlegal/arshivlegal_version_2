import mongoose from "mongoose";
import { BLOG_CATEGORIES } from "@/validators/blog.validator";

const BlogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    searchTitle: { type: String, index: true },
    slug: { type: String, unique: true, required: true, trim: true, index: true },
    content: { type: String, required: true, maxlength: 100_000 },
    thumbnail: { type: String, default: "", maxlength: 2_048 },
    thumbnailPublicId: { type: String, default: "", maxlength: 500 },
    description: { type: String, default: "", maxlength: 1_000 },
    category: { type: String, default: "General", trim: true, enum: BLOG_CATEGORIES, index: true },
    tags: { type: [String], default: [], index: true },
    duration: { type: Number, default: 1, min: 1, max: 10_000 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

BlogSchema.pre("validate", function setSearchTitle() {
  if (this.isModified("title") && this.title) this.searchTitle = this.title.toLocaleLowerCase("en-US");
});

BlogSchema.index({ isPublished: 1, createdAt: -1 });
BlogSchema.index(
  { title: "text", description: "text", content: "text", tags: "text", category: "text" },
  { weights: { title: 5, description: 3, tags: 3, category: 2, content: 1 } }
);

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "blogs_test" : "blogs";

export default mongoose.models.Blog || mongoose.model("Blog", BlogSchema, collectionName);
