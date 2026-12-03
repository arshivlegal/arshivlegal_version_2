import { z } from "zod";

export const CASE_STUDY_CATEGORIES = [
  "Trademark",
  "Patent",
  "Copyright",
  "Industrial Design",
  "Geographical Indications",
  "Trade Secrets",
];

const CLOUDINARY_HOST = "res.cloudinary.com";
const CLOUDINARY_FOLDER = "arshivLegal/uploads/";

function isCloudinaryUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === CLOUDINARY_HOST;
  } catch {
    return false;
  }
}

const requiredText = (label, max) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

// Used by React Hook Form. The image is uploaded after this validation runs, so these
// two values must remain optional in the browser. The API uses the strict schemas below.
export const caseStudyFormSchema = z.object({
  title: requiredText("Title", 180),
  court: requiredText("Court", 160),
  dateOfJudgment: z.string().min(1, "Judgment date is required"),
  overview: requiredText("Overview", 1_000),
  category: z.enum(CASE_STUDY_CATEGORIES),
  keyTakeaway: requiredText("Key takeaway", 2_000),
  heroImage: z.string().url("Invalid hero image URL").or(z.literal("")),
  heroImagePublicId: z.string().max(300).or(z.literal("")),
});

export const caseStudyCreateSchema = z.object({
  title: requiredText("Title", 180),
  court: requiredText("Court", 160),
  dateOfJudgment: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), "Invalid judgment date"),
  overview: requiredText("Overview", 1_000),
  category: z.enum(CASE_STUDY_CATEGORIES),
  content: z.string().trim().min(1, "Content is required").max(100_000, "Content is too long"),
  keyTakeaway: requiredText("Key takeaway", 2_000),
  heroImage: z.string().url("Invalid hero image URL").refine(isCloudinaryUrl, "Hero image must be a secure Cloudinary URL"),
  heroImagePublicId: z.string().trim().min(1, "Hero image ID is required").max(300)
    .refine((value) => value.startsWith(CLOUDINARY_FOLDER), "Invalid image reference"),
  isPublished: z.boolean().default(true),
}).strict();

export const caseStudyUpdateSchema = caseStudyCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field must be provided for update"
).superRefine((value, context) => {
  const imageChanged = Object.hasOwn(value, "heroImage");
  const idChanged = Object.hasOwn(value, "heroImagePublicId");
  if (imageChanged !== idChanged) {
    context.addIssue({ code: "custom", message: "Hero image URL and image ID must be updated together" });
  }
});
