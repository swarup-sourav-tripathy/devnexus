"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import {
  createConversation,
  renameConversation,
  deleteConversation,
} from "@/services/ai.service";

export const useCreateConversation = () =>
  useApiMutation(createConversation, ["conversations"]);
export const useRenameConversation = () =>
  useApiMutation(renameConversation, ["conversations"]);
export const useDeleteConversation = () =>
  useApiMutation(deleteConversation, ["conversations", "messages"]);
