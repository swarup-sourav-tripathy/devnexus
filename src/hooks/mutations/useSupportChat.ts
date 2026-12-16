"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { streamSupport } from "@/services/ai.service";
import {
  startRequest,
  finishRequest,
  cancelRequest,
} from "@/services/request-registry";
import { useSupportChatStore } from "@/store/support-chat.store";

export function cancelSupportChat() {
  const s = useSupportChatStore.getState();
  if (s.requestId) {
    cancelRequest(s.requestId);
    s.cancel(s.requestId);
  }
}

export function useSupportChat() {
  return useApiMutation(
    async (prompt: string) => {
      const text = prompt.trim();
      if (!text) throw new Error("Enter a message");
      const store = useSupportChatStore.getState();
      if (store.status === "streaming")
        throw new Error("A response is already in progress");
      const history = store.messages
        .slice(-12)
        .map(({ role, content }) => ({ role, content }));
      const id = crypto.randomUUID();
      const controller = startRequest(id);
      store.start(id, text);
      try {
        const result = await streamSupport(
          { prompt: text, history },
          {
            onDelta: (delta) =>
              useSupportChatStore.getState().append(id, delta),
          },
          controller.signal,
        );
        useSupportChatStore.getState().complete(id, result);
        return result;
      } catch (error) {
        if (controller.signal.aborted)
          useSupportChatStore.getState().cancel(id);
        else
          useSupportChatStore
            .getState()
            .fail(
              id,
              error instanceof Error ? error.message : "Support request failed",
            );
        throw error;
      } finally {
        finishRequest(id, controller);
      }
    },
    [],
    false,
  ); // Support bot is not premium-gated. Guest access is configurable.
}
