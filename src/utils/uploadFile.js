import axios from "axios";

export async function uploadFile(file) {
  if (!file) throw new Error("Choose an image before uploading");
  const formData = new FormData();
  formData.append("file", file);

  // Do not set Content-Type manually: Axios/the browser adds the required multipart boundary.
  const response = await axios.post("/api/upload", formData);
  if (!response.data?.success || !response.data?.data?.url || !response.data?.data?.public_id) {
    throw new Error(response.data?.message || "Upload failed");
  }
  return response.data.data;
}
