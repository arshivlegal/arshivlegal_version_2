"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { studyMaterialFormSchema } from "@/validators/studyMaterial.validator";
import Input from "@/components/ui/Input";
import FileInput from "@/components/ui/FileInput";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import { uploadFile } from "@/utils/uploadFile";
import { useRouter } from "next/navigation";

export default function StudyMaterialForm({ initialData = null, isEditing = false }) {
  const router = useRouter(); const [pdfFile, setPdfFile] = useState(null); const [uploading, setUploading] = useState(false); const [message, setMessage] = useState({ type: "", text: "" });
  const initialDate = initialData?.dateOfPublishing ? new Date(initialData.dateOfPublishing).toISOString().split("T")[0] : new Date().toISOString().split("T")[0];
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(studyMaterialFormSchema), mode: "onChange", defaultValues: { title: initialData?.title || "", description: initialData?.description || "", dateOfPublishing: initialDate, category: initialData?.category || "Copyright" } });
  useEffect(() => { if (!initialData) return; reset({ title: initialData.title || "", description: initialData.description || "", dateOfPublishing: initialData.dateOfPublishing ? new Date(initialData.dateOfPublishing).toISOString().split("T")[0] : initialDate, category: initialData.category || "Copyright" }); }, [initialData, reset, initialDate]);
  async function onSubmit(formData) { setMessage({ type: "", text: "" }); if (!isEditing && !pdfFile) return setMessage({ type: "error", text: "Please select a PDF file to upload." }); try { setUploading(true); const uploadedPdf = pdfFile ? await uploadFile(pdfFile) : null; const payload = { title: formData.title, description: formData.description, dateOfPublishing: formData.dateOfPublishing, category: formData.category, pdfUrl: uploadedPdf?.url || initialData?.pdfUrl || "", pdfPublicId: uploadedPdf?.public_id || initialData?.pdfPublicId || "" }; const response = isEditing ? await axios.put(`/api/study-material/${initialData._id}`, payload) : await axios.post("/api/study-material", payload); setMessage({ type: "success", text: response?.data?.message || (isEditing ? "Study material updated successfully!" : "Study material uploaded successfully!") }); setTimeout(() => router.push("/dashboard/study-material"), 800); if (!isEditing) { reset(); setPdfFile(null); } } catch (error) { setMessage({ type: "error", text: error?.response?.data?.message || "Upload failed. Make sure the file is a valid PDF." }); } finally { setUploading(false); } }
  return <form onSubmit={handleSubmit(onSubmit)} className="mx-auto mb-10 flex w-full max-w-3xl flex-col gap-s24 rounded-r16 border border-text-secondary/10 bg-white p-s32 shadow"><div className="grid grid-cols-1 gap-s24 md:grid-cols-2"><Input label="Document Title *" name="title" register={register} placeholder="e.g. Copyright Protection for Software" error={errors.title} /><Input label="Category *" name="category" register={register} placeholder="e.g. Copyright, Trademark" error={errors.category} /></div><Input type="date" label="Publish Date *" name="dateOfPublishing" register={register} error={errors.dateOfPublishing} /><Textarea label="Short Description *" name="description" register={register} placeholder="Understand how software is protected under copyright law..." error={errors.description} /><FileInput label={isEditing ? "Replace PDF Document (Leave blank to keep current)" : "Upload PDF Document *"} accept="application/pdf" onChange={(event) => { const file = event.target.files?.[0]; if (file) setPdfFile(file); }} fileName={pdfFile?.name || (isEditing ? "Existing PDF is saved." : "")} />{message.text && <div className={`rounded-r8 p-s16 text-small ${message.type === "error" ? "bg-red-main/10 text-red-main" : "bg-green-100 text-primary-main"}`}>{message.text}</div>}<Button type="submit" disabled={uploading || isSubmitting} isLoading={uploading || isSubmitting}>{uploading || isSubmitting ? "Saving..." : (isEditing ? "Update Material" : "Publish Material")}</Button></form>;
}
