const { test, expect } = require("./helpers");

async function fillTinyMce(page, text) {
  const editor = page.frameLocator('iframe[title="Rich Text Area"]');
  await editor.locator("body").fill(text);
}

test.describe("dashboard case-study form", () => {
  test("required dashboard fields stop empty submissions", async ({ admin, page }) => {
    await page.goto("/dashboard/case-study/uploads");
    await page.getByRole("button", { name: /publish case study/i }).click();
    await expect(page.getByText(/title.*required|title must/i)).toBeVisible();
  });

  test("admin can upload an image and publish through the dashboard button", async ({ admin, page }) => {
    const title = `UI upload test ${Date.now()}`;
    await page.goto("/dashboard/case-study/uploads");
    await page.locator('input[name="title"]').fill(title);
    await page.locator('input[name="court"]').fill("Delhi High Court");
    await page.locator('input[name="dateOfJudgment"]').fill("2025-01-15");
    await page.locator('textarea[name="overview"]').fill("A UI regression test overview.");
    await page.locator('textarea[name="keyTakeaway"]').fill("A UI regression test takeaway.");
    await fillTinyMce(page, "A UI regression test judgment.");
    await page.locator('input[type="file"]').setInputFiles(admin.testImage());

    const createResponse = page.waitForResponse((response) => response.url().includes("/api/case-study") && response.request().method() === "POST");
    await page.getByRole("button", { name: /publish case study/i }).click();
    expect((await createResponse).status()).toBe(201);
    await expect(page).toHaveURL(/\/dashboard\/case-study$/);
    await expect(page.getByText(title)).toBeVisible();

    const list = await page.request.get(`/api/case-study?query=${encodeURIComponent(title)}`);
    const listBody = await list.json();
    const created = listBody.data.caseStudies.find((item) => item.title === title);
    expect(created).toBeTruthy();
    admin.track(created._id);
  });

  test("admin can edit a case study through the dashboard form", async ({ admin, page }) => {
    const created = await admin.createCaseStudy();
    const newOverview = "Updated through the dashboard form.";
    await page.goto(`/dashboard/case-study/edit/${created._id}`);
    await page.locator('textarea[name="overview"]').fill(newOverview);
    const updateResponse = page.waitForResponse((response) => response.url().endsWith(`/api/case-study/${created._id}`) && response.request().method() === "PUT");
    await page.getByRole("button", { name: /update case study/i }).click();
    expect((await updateResponse).status()).toBe(200);
    const detail = await page.request.get(`/api/case-study/${created._id}`);
    expect((await detail.json()).data.overview).toBe(newOverview);
  });
});
