import { validateImageFileMeta } from "./validation";

export type UploadFolder = "covers" | "content";

export interface UploadResult {
  url: string;
  path: string;
}

export function uploadBlogImage(
  file: File,
  folder: UploadFolder,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const clientError = validateImageFileMeta(file);
  if (clientError) {
    return Promise.reject(new Error(clientError));
  }

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    });

    xhr.addEventListener("load", () => {
      let data: { url?: string; path?: string; error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && data.url && data.path) {
        onProgress?.(100);
        resolve({ url: data.url, path: data.path });
        return;
      }

      reject(
        new Error(
          data.error || "Image upload failed. Please try again."
        )
      );
    });

    xhr.addEventListener("error", () => {
      reject(
        new Error(
          "Network error while uploading image. Please check your connection."
        )
      );
    });

    xhr.addEventListener("abort", () => {
      reject(new Error("Image upload was canceled."));
    });

    xhr.send(formData);
  });
}
