import connectToDB from "@/lib/dbConnect";
import LoginAttempt from "@/models/LoginAttempt";
import { rateLimitKey } from "@/lib/adminSession";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function isLoginBlocked(ip) {
  await connectToDB();
  const key = await rateLimitKey(`login:${ip}`);
  const record = await LoginAttempt.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
  if (!record || record.attempts < MAX_ATTEMPTS) return { blocked: false, key };
  return { blocked: true, key, retryAfterSeconds: Math.max(1, Math.ceil((record.expiresAt - Date.now()) / 1000)) };
}

export async function recordFailedLogin(key) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + WINDOW_MS);
  const existing = await LoginAttempt.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { attempts: 1 } },
    { new: true }
  );
  if (existing) return existing;

  try {
    return await LoginAttempt.create({ key, attempts: 1, expiresAt });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    return LoginAttempt.findOneAndUpdate({ key }, { $inc: { attempts: 1 } }, { new: true });
  }
}

export async function clearLoginAttempts(key) {
  await LoginAttempt.deleteOne({ key });
}
