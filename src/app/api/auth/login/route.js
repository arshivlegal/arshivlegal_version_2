import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE, createAdminSession, passwordMatches } from "@/lib/adminSession";
import { clearLoginAttempts, isLoginBlocked, recordFailedLogin } from "@/lib/loginRateLimit";
import { clientIp, requireSameOrigin } from "@/lib/requestSecurity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: ADMIN_SESSION_MAX_AGE,
};

export async function POST(request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const ip = clientIp(request);
    const limit = await isLoginBlocked(ip);
    if (limit.blocked) {
      return NextResponse.json(
        { success: false, message: "Too many attempts. Try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "no-store" } }
      );
    }

    const body = await request.json().catch(() => null);
    const password = body?.password;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (typeof adminPassword !== "string" || adminPassword.length === 0) {
      console.error("ADMIN_PASSWORD is missing");
      return NextResponse.json({ success: false, message: "Login is unavailable" }, { status: 503 });
    }
    if (!(await passwordMatches(password, adminPassword))) {
      await recordFailedLogin(limit.key);
      return NextResponse.json({ success: false, message: "Incorrect password" }, { status: 401 });
    }

    const session = await createAdminSession();
    await clearLoginAttempts(limit.key);
    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_SESSION_COOKIE, session, COOKIE_OPTIONS);
    response.cookies.set("admin_auth", "", { ...COOKIE_OPTIONS, maxAge: 0 });
    return response;
  } catch (error) {
    console.error("Admin login failed", error);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
