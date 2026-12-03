"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import CardVariant from "@/components/ui/preview";
import { caseStudyFormSchema, CASE_STUDY_CATEGORIES } from "@/validators/caseStudy.validator";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import FileInput from "@/components/ui/FileInput";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import RichEditor from "@/components/RichEditor";
import { uploadFile } from "@/utils/uploadFile";
import { useRouter } from "next/navigation";

const MemoizedRichEditor = memo(RichEditor);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function cleanHtml(html) {
  return typeof html === "string"
    ? html.replace(/<div>/g, "<p>").replace(/<\/div>/g, "</p>").replace(/<p><br><\/p>/g, "").trim()
    : "";
}

function isHtmlContentEmpty(html) {
  return !html || html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim().length === 0;
}

export default function CaseStudyForm({ onSuccess, initialData = null, isEditing = false }) {
  const router = useRouter();
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialData?.heroImage || "");
  const [uploading, setUploading] = useState(false);
  const [topMessage, setTopMessage] = useState({ type: "", text: "" });
  const editorRef = useRef(initialData?.content || "");
  const defaultDate = initialData?.dateOfJudgment ? new Date(initialData.dateOfJudgment).toISOString().split("T")[0] : "";
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(caseStudyFormSchema),
    mode: "onChange",
    defaultValues: {
      title: initialData?.title || "", court: initialData?.court || "", dateOfJudgment: defaultDate,
      overview: initialData?.overview || "", category: initialData?.category || "Trademark",
      keyTakeaway: initialData?.keyTakeaway || "", heroImage: initialData?.heroImage || "",
      heroImagePublicId: initialData?.heroImagePublicId || "",
    },
  });
  const watchedTitle = watch("title");
  const watchedOverview = watch("overview");

  useEffect(() => {
    if (topMessage.type !== "error") return;
    if (cleanHtml(editorRef.current) && topMessage.text.includes("Content")) setTopMessage({ type: "", text: "" });
  }, [previewUrl, topMessage]);

  const handleEditorChange = useCallback((value) => { editorRef.current = cleanHtml(value); }, []);

  async function onSubmit(formData) {
    setTopMessage({ type: "", text: "" });
    const content = cleanHtml(editorRef.current);
    if (isHtmlContentEmpty(content)) return setTopMessage({ type: "error", text: "Full judgment content is required." });
    if (!isEditing && !thumbnailFile && !previewUrl) return setTopMessage({ type: "error", text: "Hero image is required." });
    try {
      setUploading(true);
      const uploadedImage = thumbnailFile ? await uploadFile(thumbnailFile) : null;
      const payload = {
        title: formData.title, court: formData.court, dateOfJudgment: formData.dateOfJudgment,
        overview: formData.overview, keyTakeaway: formData.keyTakeaway, content, category: formData.category,
        heroImage: uploadedImage?.url || previewUrl || formData.heroImage,
        heroImagePublicId: uploadedImage?.public_id || formData.heroImagePublicId,
      };
      const response = isEditing && initialData?._id
        ? await axios.put(`/api/case-study/${initialData._id}`, payload)
        : await axios.post("/api/case-study", payload);
      setTopMessage({ type: "success", text: response?.data?.message || (isEditing ? "Case Study updated!" : "Case Study published!") });
      if (!isEditing) {
        reset(); editorRef.current = ""; setPreviewUrl(""); setThumbnailFile(null);
      }
      onSuccess?.();
      window.setTimeout(() => router.push("/dashboard/case-study"), 1000);
    } catch (error) {
      setTopMessage({ type: "error", text: error?.response?.data?.message || "Something went wrong." });
    } finally {
      setUploading(false);
    }
  }

  function chooseFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_BYTES) {
      event.target.value = "";
      setThumbnailFile(null);
      setTopMessage({ type: "error", text: "Use a JPEG, PNG, or WebP image no larger than 5 MB." });
      return;
    }
    setThumbnailFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  return <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-s24 bg-white p-s32 rounded-r16 shadow border border-text-secondary/10 mx-auto mb-10 w-full max-w-5xl">
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-s24"><Input label="Case Title *" name="title" register={register} error={errors.title} /><Input label="Court / Jurisdiction *" name="court" register={register} error={errors.court} /></div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-s24"><Input type="date" label="Date of Judgment *" name="dateOfJudgment" register={register} error={errors.dateOfJudgment} /><Select label="Category *" name="category" register={register} error={errors.category} options={CASE_STUDY_CATEGORIES.map((value) => ({ label: value, value }))} /></div>
    <Textarea label="Short Overview (For Grid) *" name="overview" register={register} error={errors.overview} /><Textarea label="Key Takeaway *" name="keyTakeaway" register={register} error={errors.keyTakeaway} />
    <div><label className="text-default">Full Judgment Content <span className="text-red-main">*</span></label><MemoizedRichEditor value={editorRef.current} onChange={handleEditorChange} /></div>
    <FileInput label="Hero Image *" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} fileName={thumbnailFile?.name} />
    {previewUrl && <div className="relative w-48 h-32 mt-s8 group"><img src={previewUrl} alt="Hero preview" className="w-full h-full object-cover rounded-r8 border" /><button type="button" onClick={() => { setThumbnailFile(null); setPreviewUrl(""); }} className="absolute -top-2 -right-2 bg-red-700 text-white rounded-full px-s8 shadow">✕</button></div>}
    {(previewUrl || watchedTitle || watchedOverview) && <div className="flex justify-center mt-s24"><CardVariant title={watchedTitle || "Case Study Preview"} description={watchedOverview || "Case study overview preview..."} image={previewUrl || "/placeholder.jpg"} variant="blog" /></div>}
    {topMessage.text && <div className={`p-s16 rounded-r8 text-small ${topMessage.type === "error" ? "bg-red-main/10 text-red-main border border-red-main/20" : "bg-green-100 text-primary-main border border-primary-main/20"}`}>{topMessage.text}</div>}
    <Button type="submit" disabled={uploading || isSubmitting} isLoading={uploading || isSubmitting}>{uploading || isSubmitting ? (isEditing ? "Updating..." : "Publishing...") : (isEditing ? "Update Case Study" : "Publish Case Study")}</Button>
  </form>;
}
