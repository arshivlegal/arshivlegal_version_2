const { test, expect } = require("./helpers");

test.describe("case-study CRUD and public privacy", () => {
  test("admin can create, edit and delete a case study", async ({ admin, page }) => {
    const created = await admin.createCaseStudy();
    expect(created.slug).toBeTruthy();

    const updatedTitle = `${created.title} updated`;
    const update = await page.request.put(`/api/case-study/${created._id}`, {
      headers: { origin: admin.origin },
      data: { title: updatedTitle },
    });
    expect(update.status()).toBe(200);
    expect((await update.json()).data.title).toBe(updatedTitle);

    const deleted = await page.request.delete(`/api/case-study/${created._id}`, { headers: { origin: admin.origin } });
    expect(deleted.status()).toBe(200);
    const missing = await page.request.get(`/api/case-study/${created._id}`);
    expect(missing.status()).toBe(404);
  });

  test("public visitors cannot read a draft from API or page", async ({ admin, browser }) => {
    const draft = await admin.createCaseStudy({ isPublished: false });
    const publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    try {
      const api = await publicPage.request.get(`/api/case-study/${draft._id}`);
      expect(api.status()).toBe(404);
      const pageResponse = await publicPage.goto(`/case-studies/${draft.slug}`);
      expect(pageResponse.status()).toBe(404);
    } finally {
      await publicContext.close();
    }
  });

  test("published content is visible publicly", async ({ admin, browser }) => {
    const published = await admin.createCaseStudy();
    const publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    try {
      const response = await publicPage.goto(`/case-studies/${published.slug}`);
      expect(response.status()).toBe(200);
      await expect(publicPage.getByRole("heading", { name: published.title })).toBeVisible();
      await expect(publicPage.getByText("Safe automated test content.")).toBeVisible();
    } finally {
      await publicContext.close();
    }
  });
});
