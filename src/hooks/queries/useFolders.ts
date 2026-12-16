"use client";

import type { DriveFilters } from "@/types/api";
import { useFiles } from "./useFiles";

export const useFolders = (filters: DriveFilters = {}) =>
  useFiles({ ...filters, type: "folder" });
