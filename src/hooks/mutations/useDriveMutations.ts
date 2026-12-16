"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import {
  createFolder,
  renameFile,
  moveFile,
  starFile,
  trashFile,
  emptyTrash,
  getDownloadUrl,
  getPreviewUrl,
} from "@/services/drive.service";

export const useCreateFolder = () =>
  useApiMutation(createFolder, ["files", "storage"]);
export const useRenameFile = () => useApiMutation(renameFile, ["files"]);
export const useMoveFile = () => useApiMutation(moveFile, ["files"]);
export const useStarFile = () => useApiMutation(starFile, ["files"]);
export const useTrashFile = () =>
  useApiMutation(trashFile, ["files", "storage"]);
export const useEmptyTrash = () =>
  useApiMutation(emptyTrash, ["files", "storage"]);
export const useDownloadUrl = () => useApiMutation(getDownloadUrl, []);
export const usePreviewUrl = () => useApiMutation(getPreviewUrl, []);
