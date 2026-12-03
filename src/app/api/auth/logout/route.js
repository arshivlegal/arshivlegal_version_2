import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/adminSession";
import { requireSameOrigin } from "@/lib/requestSecurity";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const response = NextResponse.json({ success: true });
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 };
  response.cookies.set(ADMIN_SESSION_COOKIE, "", options);
  response.cookies.set("admin_auth", "", options);
  return response;
}
