import { z } from "zod";

export const DAILY_INSIGHT_PLATFORMS = ["Instagram", "YouTube", "LinkedIn", "Twitter", "Website"];
const title = z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title is too long");
const platform = z.enum(DAILY_INSIGHT_PLATFORMS, { error: "Please select a valid platform" });
const description = z.string().trim().min(5, "Please provide a short description").max(1_000, "Description is too long");
const httpsUrl = (message) => z.string().trim().url(message).refine((value) => new URL(value).protocol === "https:", "URL must begin with https://");
const thumbnailPublicId = z.string().trim().max(500, "Thumbnail public ID is too long");

// The browser form is allowed to leave its thumbnail blank until upload completes.
export const dailyContentFormSchema = z.object({ title, platform: platform.optional().default("Instagram"), description, externalLink: httpsUrl("Please provide a valid URL"), thumbnail: z.string().trim().max(2_048).optional().or(z.literal("")), thumbnailPublicId: thumbnailPublicId.optional().or(z.literal("")) });
export const dailyContentCreateSchema = z.object({ title, platform, description, externalLink: httpsUrl("Please provide a valid URL (include https://)"), thumbnail: httpsUrl("Invalid thumbnail URL"), thumbnailPublicId: thumbnailPublicId.optional().default(""), isPublished: z.boolean().optional().default(true) }).strict();
export const dailyContentUpdateSchema = z.object({ title: title.optional(), platform: platform.optional(), description: description.optional(), externalLink: httpsUrl("Please provide a valid URL").optional(), thumbnail: httpsUrl("Invalid thumbnail URL").optional(), thumbnailPublicId: thumbnailPublicId.optional(), isPublished: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, { message: "At least one field must be provided for update" });
