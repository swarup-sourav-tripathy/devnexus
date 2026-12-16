"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { savePlayground, deletePlayground } from "@/services/ai.service";

export const useSavePlayground = () =>
  useApiMutation(savePlayground, ["playgrounds"]);
export const useDeletePlayground = () =>
  useApiMutation(deletePlayground, ["playgrounds"]);
