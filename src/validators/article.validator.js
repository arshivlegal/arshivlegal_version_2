import { z } from "zod";

export const ARTICLE_CATEGORIES = ["IP Law", "Technology Law", "Corporate", "Litigation", "Legal Tech", "General"];
const title = z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title is too long");
const author = z.string().trim().min(2, "Author name is required").max(120, "Author name is too long");
const category = z.enum(ARTICLE_CATEGORIES);
const excerpt = z.string().trim().min(10, "Please provide a short excerpt or summary").max(1_000, "Excerpt is too long");
const content = z.string().max(100_000, "Content is too long");
const thumbnail = z.string().trim().url("Invalid thumbnail URL").max(2_048, "Thumbnail URL is too long");
const thumbnailPublicId = z.string().trim().max(500, "Thumbnail public ID is too long");

// Browser validation permits an empty image field until the upload step completes.
export const articleFormSchema = z.object({ title, author, dateOfPublishing: z.string().min(1, "Publication date is required"), category: category.optional().default("IP Law"), excerpt, thumbnail: z.string().trim().max(2_048).optional().or(z.literal("")), thumbnailPublicId: thumbnailPublicId.optional().or(z.literal("")) });
export const articleCreateSchema = z.object({ title, author, dateOfPublishing: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), "Invalid publication date"), category: category.optional().default("IP Law"), excerpt, content, thumbnail, thumbnailPublicId: thumbnailPublicId.optional().default(""), isPublished: z.boolean().optional().default(true) }).strict();
export const articleUpdateSchema = z.object({ title: title.optional(), author: author.optional(), dateOfPublishing: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), "Invalid publication date").optional(), category: category.optional(), excerpt: excerpt.optional(), content: content.optional(), thumbnail: thumbnail.optional(), thumbnailPublicId: thumbnailPublicId.optional(), isPublished: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, { message: "At least one field must be provided for update" });
