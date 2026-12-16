import { api, apiPath, ApiError, idPath, json } from "@/lib/api-client";
import type {
  DriveItem,
  DriveFilters,
  Page,
  SignedFileUrl,
  StorageUsage,
} from "@/types/api";

export const getFiles = (filters: DriveFilters = {}, signal?: AbortSignal) =>
  api<Page<DriveItem>>(apiPath("/api/files", filters), { signal });
export const getFile = (id: string, signal?: AbortSignal) =>
  api<DriveItem>(`/api/files/${idPath(id)}`, { signal });
export const getStorageUsage = (signal?: AbortSignal) =>
  api<StorageUsage>("/api/storage/usage", { signal });
export const createFolder = (input: {
  name: string;
  parentId: string | null;
}) => api<DriveItem>("/api/folders", json("POST", input));
export const renameFile = ({ id, name }: { id: string; name: string }) =>
  api<DriveItem>(`/api/files/${idPath(id)}`, json("PATCH", { name }));
export const moveFile = ({
  id,
  parentId,
}: {
  id: string;
  parentId: string | null;
}) => api<DriveItem>(`/api/files/${idPath(id)}`, json("PATCH", { parentId }));
export const starFile = ({
  id,
  isStarred,
}: {
  id: string;
  isStarred: boolean;
}) => api<DriveItem>(`/api/files/${idPath(id)}`, json("PATCH", { isStarred }));
export const trashFile = ({ id, isTrash }: { id: string; isTrash: boolean }) =>
  api<DriveItem>(`/api/files/${idPath(id)}`, json("PATCH", { isTrash }));
export const deleteFile = (id: string) =>
  api<void>(`/api/files/${idPath(id)}`, json("DELETE"));
export const emptyTrash = () =>
  api<void>("/api/files/empty-trash", json("POST"));
export const getDownloadUrl = (id: string) =>
  api<SignedFileUrl>(`/api/files/${idPath(id)}/download`);
export const getPreviewUrl = (id: string) =>
  api<SignedFileUrl>(`/api/files/${idPath(id)}/preview`);

export interface UploadFileInput {
  file: File;
  parentId: string | null;
  relativePath?: string;
}

// XHR enables reliable upload progress. The Next.js route owns the ImageKit upload.
// A bulk folder uploader submits each file with its validated relative path.
export function uploadFile(
  input: UploadFileInput,
  progress: (value: number) => void,
  signal: AbortSignal,
): Promise<DriveItem> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Cancelled", "AbortError"));
      return;
    }
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append("file", input.file);
    if (input.parentId) form.append("parentId", input.parentId);
    if (input.relativePath) form.append("relativePath", input.relativePath);
    xhr.open("POST", "/api/files/upload");
    xhr.responseType = "json";
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (event) => {
      // Leave 100% for confirmation from the server, not merely transmission.
      if (event.lengthComputable)
        progress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response)
        resolve(xhr.response as DriveItem);
      else
        reject(
          new ApiError(xhr.status, xhr.response?.message || "Upload failed"),
        );
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.ontimeout = () => reject(new Error("Upload timed out"));
    xhr.onabort = () => reject(new DOMException("Cancelled", "AbortError"));
    if (signal.aborted) {
      signal.removeEventListener("abort", abort);
      reject(new DOMException("Cancelled", "AbortError"));
      return;
    }
    xhr.send(form);
  });
}
