"use client";

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { Attachment, AIResult } from "@/types/api";

interface AIWorkspaceState {
  conversationId: string | null;
  prompt: string;
  attachments: Attachment[];
  requestId: string | null;
  streamingText: string;
  status: "idle" | "streaming" | "completed" | "failed" | "cancelled";
  toolStatus: string | null;
  error: string | null;
  result: AIResult | null;
  setConversation: (id: string | null) => void;
  setPrompt: (value: string) => void;
  addAttachment: (attachment: Attachment) => void;
  removeAttachment: (id: string) => void;
  clearComposer: () => void;
  start: (requestId: string) => void;
  append: (requestId: string, delta: string) => void;
  setToolStatus: (requestId: string, status: string) => void;
  complete: (requestId: string, result: AIResult) => void;
  fail: (requestId: string, message: string) => void;
  cancel: (requestId: string) => void;
  reset: () => void;
}

const initial = () => ({
  conversationId: null, prompt: "", attachments: [] as Attachment[],
  requestId: null, streamingText: "", status: "idle" as const,
  toolStatus: null, error: null, result: null,
});

export const useAIWorkspaceStore = create<AIWorkspaceState>()(devtools((set) => ({
  ...initial(),
  setConversation: (conversationId) => set((s) =>
    s.conversationId === conversationId ? s : { ...initial(), conversationId }),
  setPrompt: (prompt) => set({ prompt }),
  addAttachment: (attachment) => set((s) => ({
    attachments: s.attachments.some((a) => a.id === attachment.id)
      ? s.attachments : [...s.attachments, attachment],
  })),
  removeAttachment: (id) => set((s) => ({ attachments: s.attachments.filter((a) => a.id !== id) })),
  clearComposer: () => set({ prompt: "", attachments: [] }),
  start: (requestId) => set({ requestId, streamingText: "", status: "streaming", toolStatus: null, error: null, result: null }),
  append: (id, delta) => set((s) => s.requestId === id && s.status === "streaming"
    ? { streamingText: s.streamingText + delta } : s),
  setToolStatus: (id, toolStatus) => set((s) => s.requestId === id && s.status === "streaming" ? { toolStatus } : s),
  complete: (id, result) => set((s) => s.requestId === id && s.status === "streaming" ?
    { status: "completed", result, streamingText: result.message.content, toolStatus: null } : s),
  fail: (id, error) => set((s) => s.requestId === id && s.status === "streaming" ? { status: "failed", error, toolStatus: null } : s),
  cancel: (id) => set((s) => s.requestId === id && s.status === "streaming" ? { status: "cancelled", toolStatus: null } : s),
  reset: () => set(initial()),
}), { name: "AIWorkspaceStore", enabled: process.env.NODE_ENV === "development" }));
