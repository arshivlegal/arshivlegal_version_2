import mongoose from "mongoose";

const StudyMaterialSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, trim: true, maxlength: 1_000 },
  dateOfPublishing: { type: Date, required: true, default: Date.now, index: true },
  category: { type: String, required: true, trim: true, default: "General", maxlength: 80, index: true },
  pdfUrl: { type: String, required: true, maxlength: 2_048 },
  pdfPublicId: { type: String, required: true, maxlength: 500 },
  isPublished: { type: Boolean, default: true, index: true },
}, { timestamps: true });

StudyMaterialSchema.index({ isPublished: 1, dateOfPublishing: -1 });
StudyMaterialSchema.index({ title: "text", description: "text", category: "text" }, { weights: { title: 4, description: 2, category: 2 } });
const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "studymaterials_test" : "studymaterials";
export default mongoose.models.StudyMaterial || mongoose.model("StudyMaterial", StudyMaterialSchema, collectionName);
