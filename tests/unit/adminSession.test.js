import { beforeEach, describe, expect, it } from "vitest";
import { createAdminSession, passwordMatches, verifyAdminSession } from "@/lib/adminSession";

beforeEach(() => { process.env.ADMIN_SESSION_SECRET = "test-only-session-secret-that-is-longer-than-thirty-two-characters"; });

describe("admin session", () => {
  it("accepts a newly signed session", async () => expect(await verifyAdminSession(await createAdminSession())).toMatchObject({ role: "admin" }));
  it("rejects a changed session", async () => {
    const token = await createAdminSession();
    expect(await verifyAdminSession(`${token.slice(0, -1)}x`)).toBeNull();
  });
  it("does not accept a missing or wrong password", async () => {
    expect(await passwordMatches(undefined, "real-password")).toBe(false);
    expect(await passwordMatches("wrong-password", "real-password")).toBe(false);
  });
});
