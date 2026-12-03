"use client";

import { useCallback, useEffect, useRef, useState, memo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import CardVariant from "@/components/ui/preview";
import { BLOG_CATEGORIES, blogFormSchema } from "@/validators/blog.validator";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import FileInput from "@/components/ui/FileInput";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import RichEditor from "@/components/RichEditor";
import { uploadFile } from "@/utils/uploadFile";
import { useRouter } from "next/navigation";

const MemoizedRichEditor = memo(RichEditor);

function cleanHtml(html) {
  if (!html) return "";
  const cleaned = html
    .replace(/<div>/g, "<p>")
    .replace(/<\/div>/g, "</p>")
    .replace(/<p><br><\/p>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return cleaned.replace(/<[^>]+>/g, "").trim() ? cleaned : "";
}

export default function BlogForm({ onSuccess, initialData = null, isEditing = false }) {
  const router = useRouter();
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialData?.thumbnail || "");
  const [uploading, setUploading] = useState(false);
  const [topMessage, setTopMessage] = useState({ type: "", text: "" });
  const [tags, setTags] = useState(initialData?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [tagError, setTagError] = useState("");
  const editorRef = useRef(initialData?.content || "");

  const { register, handleSubmit, reset, watch, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(blogFormSchema),
    mode: "onChange",
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      category: initialData?.category || "General",
      thumbnail: initialData?.thumbnail || "",
      thumbnailPublicId: initialData?.thumbnailPublicId || "",
    },
  });
  const watchedTitle = watch("title");
  const watchedDescription = watch("description");

  useEffect(() => {
    if (!initialData) return;
    reset({
      title: initialData.title || "",
      description: initialData.description || "",
      category: initialData.category || "General",
      thumbnail: initialData.thumbnail || "",
      thumbnailPublicId: initialData.thumbnailPublicId || "",
    });
    setPreviewUrl(initialData.thumbnail || "");
    editorRef.current = initialData.content || "";
    setTags(initialData.tags || []);
  }, [initialData, reset]);

  useEffect(() => {
    if (errors.title && watchedTitle?.trim().length >= 3) clearErrors("title");
  }, [watchedTitle, errors.title, clearErrors]);

  const handleEditorChange = useCallback((value) => {
    editorRef.current = cleanHtml(value);
  }, []);

  function addTag() {
    const value = tagInput.trim().replace(/,$/, "");
    if (!value) return;
    if (tags.some((tag) => tag.toLocaleLowerCase("en-US") === value.toLocaleLowerCase("en-US"))) {
      setTagError("Tag already exists");
      return;
    }
    if (tags.length >= 20) {
      setTagError("A blog can have at most 20 tags");
      return;
    }
    setTags((current) => [...current, value]);
    setTagInput("");
    setTagError("");
  }

  async function onSubmit(formData) {
    setTopMessage({ type: "", text: "" });
    const content = cleanHtml(editorRef.current);
    if (!content) return setTopMessage({ type: "error", text: "Content is required. Please write your Blog content." });
    if (tags.length === 0) {
      setTagError("At least one tag is required");
      return setTopMessage({ type: "error", text: "At least one tag is required." });
    }
    if (!isEditing && !thumbnailFile && !previewUrl) {
      return setTopMessage({ type: "error", text: "Thumbnail image is required." });
    }

    try {
      setUploading(true);
      const uploadedImage = thumbnailFile ? await uploadFile(thumbnailFile) : null;
      const payload = {
        title: formData.title,
        description: formData.description || "",
        content,
        category: formData.category,
        tags,
        thumbnail: uploadedImage?.url || previewUrl || formData.thumbnail,
        thumbnailPublicId: uploadedImage?.public_id || formData.thumbnailPublicId || "",
      };
      const response = isEditing && initialData?._id
        ? await axios.put(`/api/blog/${initialData._id}`, payload)
        : await axios.post("/api/blog", payload);
      setTopMessage({ type: "success", text: response?.data?.message || (isEditing ? "Blog updated successfully!" : "Blog published successfully!") });
      if (!isEditing) {
        reset();
        editorRef.current = "";
        setPreviewUrl("");
        setThumbnailFile(null);
        setTags([]);
        setTagInput("");
      }
      onSuccess?.();
      setTimeout(() => router.push("/dashboard/blog"), 800);
    } catch (error) {
      setTopMessage({ type: "error", text: error?.response?.data?.message || error?.response?.data?.error || "Something went wrong." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-s24 rounded-r16 border border-text-secondary/10 bg-white p-s32 shadow">
      <Input label="Blog Title" name="title" register={register} placeholder="Enter blog title" error={errors.title} />
      <Textarea label="Description" name="description" register={register} placeholder="Short note" error={errors.description} />
      <div>
        <label className="text-default">Content <span className="text-red-main">*</span></label>
        <MemoizedRichEditor value={editorRef.current} onChange={handleEditorChange} />
      </div>
      <Select label="Category" name="category" register={register} error={errors.category} options={BLOG_CATEGORIES.map((value) => ({ label: value, value }))} />
      <div>
        <label className="text-default">Tags <span className="text-red-main">*</span> <span className="body-small">(Press Enter or comma)</span></label>
        <div className="mt-s8 flex gap-s8">
          <Input
            type="text"
            value={tagInput}
            onChange={(event) => { setTagInput(event.target.value); setTagError(""); }}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addTag(); } }}
            placeholder="e.g. civil-law"
          />
        </div>
        {tagError && <p className="body-small p-1 text-red-main">{tagError}</p>}
        {tags.length > 0 && <div className="mt-s8 flex flex-wrap gap-s8">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-2 rounded-full bg-secondary-main px-s16 py-s8 text-primary-main">{tag}<button type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} className="body-default text-red-main" aria-label={`Remove ${tag}`}>×</button></span>)}</div>}
      </div>
      <FileInput
        label="Thumbnail Image"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setThumbnailFile(file);
          setPreviewUrl(URL.createObjectURL(file));
        }}
        fileName={thumbnailFile?.name}
      />
      {previewUrl && <div className="group relative mt-s8 h-32 w-48"><img src={previewUrl} alt="Thumbnail preview" className="h-full w-full rounded-r8 border object-cover transition group-hover:opacity-70" /><button type="button" onClick={() => { setThumbnailFile(null); setPreviewUrl(""); }} className="absolute -right-2 -top-2 rounded-full bg-red-700 px-s8 text-white shadow transition-transform hover:bg-red-800 group-hover:scale-110">✕</button></div>}
      {(previewUrl || watchedTitle || watchedDescription) && <div className="mt-s24 flex justify-center"><CardVariant title={watchedTitle || "Blog Title Preview"} description={watchedDescription || "Blog description preview..."} image={previewUrl || "/placeholder.jpg"} variant="blog" /></div>}
      {topMessage.text && <div className={`rounded-r8 border p-s16 text-small ${topMessage.type === "error" ? "border-red-main/20 bg-red-main/10 text-red-main" : "border-primary-main/20 bg-green-100 text-primary-main"}`}>{topMessage.text}</div>}
      <Button type="submit" disabled={uploading || isSubmitting} isLoading={uploading || isSubmitting}>{uploading || isSubmitting ? (isEditing ? "Updating..." : "Publishing...") : (isEditing ? "Update Blog" : "Publish Blog")}</Button>
    </form>
  );
}
