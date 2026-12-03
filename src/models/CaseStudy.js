import mongoose from "mongoose";
import { CASE_STUDY_CATEGORIES } from "@/validators/caseStudy.validator";

const CaseStudySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    searchTitle: { type: String, index: true },
    slug: { type: String, unique: true, required: true, trim: true, index: true },
    court: { type: String, required: true, trim: true, maxlength: 160 },
    dateOfJudgment: { type: Date, required: true, index: true },
    overview: { type: String, required: true, maxlength: 1_000 },
    category: { type: String, required: true, trim: true, enum: CASE_STUDY_CATEGORIES, index: true },
    heroImage: { type: String, required: true },
    heroImagePublicId: { type: String, required: true },
    content: { type: String, required: true, maxlength: 100_000 },
    keyTakeaway: { type: String, required: true, maxlength: 2_000 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

CaseStudySchema.pre("validate", function setSearchTitle() {
  if (this.isModified("title") && this.title) this.searchTitle = this.title.toLocaleLowerCase("en-US");
});

CaseStudySchema.index({ isPublished: 1, dateOfJudgment: -1 });
CaseStudySchema.index(
  { title: "text", court: "text", overview: "text", category: "text", keyTakeaway: "text", content: "text" },
  { weights: { title: 5, court: 4, category: 3, overview: 2, keyTakeaway: 2, content: 1 } }
);

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "casestudies_test" : "casestudies";

export default mongoose.models.CaseStudy || mongoose.model("CaseStudy", CaseStudySchema, collectionName);
