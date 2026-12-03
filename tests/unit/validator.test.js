import { describe, expect, it } from "vitest";
import { caseStudyCreateSchema, caseStudyFormSchema } from "@/validators/caseStudy.validator";

const serverPayload = {
  title: "Yahoo v Akash", court: "Delhi High Court", dateOfJudgment: "2025-01-15",
  overview: "A sufficiently detailed overview.", category: "Trademark", content: "<p>Content</p>",
  keyTakeaway: "A valid takeaway.", heroImage: "https://res.cloudinary.com/demo/image/upload/test.png",
  heroImagePublicId: "arshivLegal/uploads/test", isPublished: true,
};

describe("case-study validation", () => {
  it("accepts a complete server payload", () => expect(caseStudyCreateSchema.safeParse(serverPayload).success).toBe(true));
  it("rejects unknown fields and invalid categories", () => {
    expect(caseStudyCreateSchema.safeParse({ ...serverPayload, category: "Anything", role: "admin" }).success).toBe(false);
  });
  it("rejects a non-Cloudinary image and an unsafe public ID", () => {
    expect(caseStudyCreateSchema.safeParse({ ...serverPayload, heroImage: "https://evil.test/image.png" }).success).toBe(false);
    expect(caseStudyCreateSchema.safeParse({ ...serverPayload, heroImagePublicId: "other-folder/image" }).success).toBe(false);
  });
  it("allows the dashboard form to validate before its selected image is uploaded", () => {
    const formData = { ...serverPayload, heroImage: "", heroImagePublicId: "" };
    delete formData.content;
    delete formData.isPublished;
    expect(caseStudyFormSchema.safeParse(formData).success).toBe(true);
  });
});
