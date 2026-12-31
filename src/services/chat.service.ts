import { api, json } from "@/lib/api-client";

import type {
  ChatTokenResponse,
  DirectConversation,
} from "@/types/chat";

export const getChatToken = (signal?: AbortSignal) =>
  api<ChatTokenResponse>("/api/chat/token", {
    ...json("POST"),
    signal,
  });

export const createDirectConversation = (
  recipientId: string,
) =>
  api<DirectConversation>(
    "/api/chat/conversations",
    json("POST", { recipientId }),
  );
