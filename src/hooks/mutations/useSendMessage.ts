"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { streamAI } from "@/services/ai.service";
import {
  startRequest,
  finishRequest,
  cancelRequest,
} from "@/services/request-registry";
import { useAIWorkspaceStore } from "@/store/ai-workspace.store";
import type { AIRequest } from "@/types/api";

export function cancelAI() {
  const s = useAIWorkspaceStore.getState();
  if (s.requestId) {
    cancelRequest(s.requestId);
    s.cancel(s.requestId);
  }
}

export function useSendMessage() {
  return useApiMutation(
    async (input: AIRequest) => {
      if (!input.prompt.trim()) throw new Error("Enter a message");
      if (useAIWorkspaceStore.getState().status === "streaming")
        throw new Error("A response is already in progress");
      const id = crypto.randomUUID();
      const controller = startRequest(id);
      const store = useAIWorkspaceStore.getState();
      store.setConversation(input.conversationId);
      store.start(id);
      try {
        const result = await streamAI(
          input,
          {
            onDelta: (delta) =>
              useAIWorkspaceStore.getState().append(id, delta),
            onStatus: (status) =>
              useAIWorkspaceStore.getState().setToolStatus(id, status),
          },
          controller.signal,
        );
        useAIWorkspaceStore.getState().complete(id, result);
        // Clear composer explicitly on submit in the component, not at completion:
        // the user may already be composing the next message.
        return result;
      } catch (error) {
        if (controller.signal.aborted)
          useAIWorkspaceStore.getState().cancel(id);
        else
          useAIWorkspaceStore
            .getState()
            .fail(
              id,
              error instanceof Error ? error.message : "AI request failed",
            );
        throw error;
      } finally {
        finishRequest(id, controller);
      }
    },
    ["messages", "conversations", "usage"],
  );
}
