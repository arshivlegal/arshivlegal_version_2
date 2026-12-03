import mongoose from "mongoose";

const LoginAttemptSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    attempts: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

const collectionName = process.env.USE_TEST_COLLECTIONS === "true" ? "loginattempts_test" : "loginattempts";

export default mongoose.models.LoginAttempt || mongoose.model("LoginAttempt", LoginAttemptSchema, collectionName);
