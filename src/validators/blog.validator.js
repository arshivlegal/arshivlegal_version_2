import { z } from "zod";

export const BLOG_CATEGORIES = [
  "General",
  "Corporate Law",
  "Criminal Law",
  "Family Law",
  "Property Law",
  "Employment Law",
  "Intellectual Property",
  "Immigration Law",
  "Contract Law",
  "Consumer Protection",
  "Tax Law",
  "Civil Litigation",
];

const title = z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title is too long");
const description = z.string().trim().max(1_000, "Description is too long");
const content = z.string().max(100_000, "Content is too long");
const category = z.enum(BLOG_CATEGORIES);
const tag = z.string().trim().min(1, "Tags cannot be empty").max(60, "A tag is too long");
const thumbnail = z.string().trim().url("Invalid thumbnail URL").max(2_048, "Thumbnail URL is too long");
const thumbnailPublicId = z.string().trim().max(500, "Thumbnail public ID is too long");

// Browser form validation intentionally permits no thumbnail before upload runs.
export const blogFormSchema = z.object({
  title,
  description: description.optional().default(""),
  category: category.optional().default("General"),
  thumbnail: z.string().trim().max(2_048).optional().or(z.literal("")),
  thumbnailPublicId: thumbnailPublicId.optional().or(z.literal("")),
});

export const blogCreateSchema = z.object({
  title,
  description: description.optional().default(""),
  content,
  category: category.optional().default("General"),
  tags: z.array(tag).min(1, "At least one tag is required").max(20, "Too many tags").transform((tags) => [...new Set(tags)]),
  thumbnail,
  thumbnailPublicId: thumbnailPublicId.optional().default(""),
  isPublished: z.boolean().optional().default(true),
}).strict();

export const blogUpdateSchema = z.object({
  title: title.optional(),
  description: description.optional(),
  content: content.optional(),
  category: category.optional(),
  tags: z.array(tag).min(1, "At least one tag is required").max(20, "Too many tags").transform((tags) => [...new Set(tags)]).optional(),
  thumbnail: thumbnail.optional(),
  thumbnailPublicId: thumbnailPublicId.optional(),
  isPublished: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: "At least one field must be provided for update" });
