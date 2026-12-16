"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { uploadFile, type UploadFileInput } from "@/services/drive.service";
import {
  startRequest,
  finishRequest,
  cancelRequest,
} from "@/services/request-registry";
import { useDriveStore } from "@/store/drive.store";

export const cancelUpload = (uploadId: string) => cancelRequest(uploadId);

export function useUploadFile() {
  return useApiMutation(
    async ({ uploadId, ...input }: UploadFileInput & { uploadId: string }) => {
      const controller = startRequest(uploadId);
      useDriveStore.getState().updateUploadStatus(uploadId, "uploading");
      try {
        const item = await uploadFile(
          input,
          (progress) => {
            if (!controller.signal.aborted)
              useDriveStore.getState().updateUploadProgress(uploadId, progress);
          },
          controller.signal,
        );
        if (!controller.signal.aborted)
          useDriveStore.getState().updateUploadStatus(uploadId, "completed");
        return item;
      } catch (error) {
        useDriveStore
          .getState()
          .updateUploadStatus(
            uploadId,
            controller.signal.aborted ? "cancelled" : "failed",
            error instanceof Error ? error.message : "Upload failed",
          );
        throw error;
      } finally {
        finishRequest(uploadId, controller);
      }
    },
    ["files", "storage"],
  );
}
