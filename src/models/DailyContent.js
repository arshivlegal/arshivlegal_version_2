import mongoose from "mongoose";
import { DAILY_INSIGHT_PLATFORMS } from "@/validators/dailyContent.validator";

const DailyContentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  platform: { type: String, required: true, enum: DAILY_INSIGHT_PLATFORMS, default: "Website", index: true },
  description: { type: String, required: true, trim: true, maxlength: 1_000 },
  externalLink: { type: String, required: true, maxlength: 2_048 },
  thumbnail: { type: String, required: true, maxlength: 2_048 },
  thumbnailPublicId: { type: String, default: "", maxlength: 500 },
  isPublished: { type: Boolean, default: true, index: true },
}, { timestamps: true });

DailyContentSchema.index({ isPublished: 1, createdAt: -1 });
DailyContentSchema.index({ title: "text", description: "text" }, { weights: { title: 4, description: 1 } });
const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "dailycontents_test" : "dailycontents";
export default mongoose.models.DailyContent || mongoose.model("DailyContent", DailyContentSchema, collectionName);
