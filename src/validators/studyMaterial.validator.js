import { z } from "zod";

const title = z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title is too long");
const description = z.string().trim().min(10, "Please provide a short description").max(1_000, "Description is too long");
const category = z.string().trim().min(1, "Category is required").max(80, "Category is too long");
const pdfUrl = z.string().trim().url("Invalid PDF URL").max(2_048, "PDF URL is too long").refine((value) => { try { const url = new URL(value); return url.protocol === "https:" && url.pathname.toLocaleLowerCase("en-US").endsWith(".pdf"); } catch { return false; } }, "PDF URL must be an HTTPS .pdf file");
const pdfPublicId = z.string().trim().min(1, "PDF Public ID is required").max(500, "PDF Public ID is too long");

export const studyMaterialFormSchema = z.object({ title, description, dateOfPublishing: z.string().min(1, "Date is required"), category });
export const studyMaterialCreateSchema = z.object({ title, description, dateOfPublishing: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), "Invalid publication date"), category: category.optional().default("General"), pdfUrl, pdfPublicId, isPublished: z.boolean().optional().default(true) }).strict();
export const studyMaterialUpdateSchema = z.object({ title: title.optional(), description: description.optional(), dateOfPublishing: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), "Invalid publication date").optional(), category: category.optional(), pdfUrl: pdfUrl.optional(), pdfPublicId: pdfPublicId.optional(), isPublished: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, { message: "At least one field must be provided for update" });
