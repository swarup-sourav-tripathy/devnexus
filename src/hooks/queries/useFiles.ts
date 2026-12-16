"use client";

import { useApiQuery } from "@/hooks/query-helpers";
import { getFiles, getFile, getStorageUsage } from "@/services/drive.service";
import type { DriveFilters } from "@/types/api";

export const useFiles = (filters: DriveFilters = {}) =>
  useApiQuery(["files", "list", filters], (signal) =>
    getFiles(filters, signal),
  );
export const useFile = (id: string) =>
  useApiQuery(["files", "detail", id], (signal) => getFile(id, signal), {
    enabled: Boolean(id),
  });
export const useStorageUsage = () => useApiQuery(["storage"], getStorageUsage);
