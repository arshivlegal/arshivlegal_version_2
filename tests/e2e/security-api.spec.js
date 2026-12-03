const { test, expect, origin, validPayload } = require("./helpers");

test.describe("case-study API security", () => {
  test("rejects create, edit, delete and upload when not signed in", async ({ page }) => {
    await page.goto("/");
    const headers = { origin };
    const create = await page.request.post("/api/case-study", { headers, data: {} });
    const edit = await page.request.put("/api/case-study/000000000000000000000000", { headers, data: {} });
    const remove = await page.request.delete("/api/case-study/000000000000000000000000", { headers });
    const upload = await page.request.post("/api/upload", { headers, multipart: { file: { name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") } } });
    expect(create.status()).toBe(401);
    expect(edit.status()).toBe(401);
    expect(remove.status()).toBe(401);
    expect(upload.status()).toBe(401);
  });

  test("does not trust the old forgeable admin_auth cookie", async ({ context, page }) => {
    await context.addCookies([{ name: "admin_auth", value: "true", url: origin }]);
    await page.goto("/");
    const response = await page.request.post("/api/case-study", { headers: { origin }, data: {} });
    expect(response.status()).toBe(401);
  });

  test("rate-limits repeated failed logins", async ({ page }) => {
    await page.goto("/");
    const ip = `198.51.100.${Math.floor(Math.random() * 200) + 1}`;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await page.request.post("/api/auth/login", { headers: { origin, "x-forwarded-for": ip }, data: { password: "wrong-password" } });
      expect(response.status()).toBe(401);
    }
    const blocked = await page.request.post("/api/auth/login", { headers: { origin, "x-forwarded-for": ip }, data: { password: "wrong-password" } });
    expect(blocked.status()).toBe(429);
  });

  test("validates uploaded file bytes and size", async ({ admin, page }) => {
    const invalid = await page.request.post("/api/upload", {
      headers: { origin: admin.origin },
      multipart: { file: { name: "looks-like-image.png", mimeType: "image/png", buffer: Buffer.from("not actually an image") } },
    });
    expect(invalid.status()).toBe(415);

    const tooLarge = await page.request.post("/api/upload", {
      headers: { origin: admin.origin },
      multipart: { file: { name: "large.png", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) } },
    });
    expect(tooLarge.status()).toBe(400);
  });

  test("validates payloads and sanitizes stored HTML", async ({ admin, page }) => {
    const asset = await admin.uploadImage();
    const invalid = await page.request.post("/api/case-study", { headers: { origin: admin.origin }, data: validPayload(asset, { category: "Not a category" }) });
    expect(invalid.status()).toBe(400);

    const created = await admin.createCaseStudy({ content: "<p>Safe content</p><script>alert('xss')</script>" });
    const response = await page.request.get(`/api/case-study/${created._id}`);
    const body = await response.json();
    expect(body.data.content).toContain("Safe content");
    expect(body.data.content).not.toContain("script");
  });
});
