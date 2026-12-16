"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { deleteFile } from "@/services/drive.service";

export const useDeleteFile = () =>
  useApiMutation(deleteFile, ["files", "storage"]);
