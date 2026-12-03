import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/adminSession";

export async function getAdminSession(request) {
  return verifyAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function requireAdmin(request) {
  const session = await getAdminSession(request);
  if (session) return { session, response: null };
  return {
    session: null,
    response: NextResponse.json(
      { success: false, message: "Authentication required" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    ),
  };
}

export function requireSameOrigin(request) {
  const origin = request.headers.get("origin");
  const expectedOrigin = new URL(request.url).origin;
  if (origin === expectedOrigin) return null;
  return NextResponse.json(
    { success: false, message: "Invalid request origin" },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}

export function clientIp(request) {
  // On Vercel and other managed hosts this header is set by the trusted proxy.
  // Self-hosted deployments must overwrite it at their reverse proxy.
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}
