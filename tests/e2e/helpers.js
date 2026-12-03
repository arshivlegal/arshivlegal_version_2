const { test: base, expect } = require("@playwright/test");

const PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLyzQAAAABJRU5ErkJggg==";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const origin = new URL(baseURL).origin;

function testImage() {
  return { name: "case-study-test.png", mimeType: "image/png", buffer: Buffer.from(PNG_BASE64, "base64") };
}

function validPayload(asset, overrides = {}) {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    title: `E2E Case Study ${stamp}`,
    court: "Delhi High Court",
    dateOfJudgment: "2025-01-15",
    overview: "A case study created only in the isolated automated-test environment.",
    category: "Trademark",
    content: "<p>Safe automated test content.</p>",
    keyTakeaway: "Automated test takeaway.",
    heroImage: asset.url,
    heroImagePublicId: asset.public_id,
    isPublished: true,
    ...overrides,
  };
}

async function login(page) {
  const password = process.env.TEST_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("Set TEST_ADMIN_PASSWORD in .env.test.local");
  await page.goto("/");
  const response = await page.request.post("/api/auth/login", {
    headers: { origin },
    data: { password },
  });
  expect(response.status()).toBe(200);
}

async function uploadImage(page) {
  const response = await page.request.post("/api/upload", {
    headers: { origin },
    multipart: { file: testImage() },
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  return body.data;
}

exports.test = base.extend({
  admin: async ({ page }, use) => {
    await login(page);
    const createdIds = [];
    const admin = {
      origin,
      testImage,
      track: (id) => createdIds.push(id),
      uploadImage: () => uploadImage(page),
      createCaseStudy: async (overrides = {}) => {
        const asset = await uploadImage(page);
        const response = await page.request.post("/api/case-study", {
          headers: { origin },
          data: validPayload(asset, overrides),
        });
        expect(response.status()).toBe(201);
        const body = await response.json();
        createdIds.push(body.data._id);
        return body.data;
      },
    };

    try {
      await use(admin);
    } finally {
      for (const id of createdIds.reverse()) {
        await page.request.delete(`/api/case-study/${id}`, { headers: { origin } });
      }
    }
  },
});

exports.expect = expect;
exports.baseURL = baseURL;
exports.origin = origin;
exports.validPayload = validPayload;
