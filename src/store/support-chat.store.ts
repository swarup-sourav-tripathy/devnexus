"use client";

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { SupportResult, Citation } from "@/types/api";

interface SupportMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

interface SupportChatState {
  open: boolean;
  input: string;
  messages: SupportMessage[];
  requestId: string | null;
  status: "idle" | "streaming" | "failed";
  streamingText: string;
  error: string | null;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  setInput: (input: string) => void;
  start: (id: string, prompt: string) => void;
  append: (id: string, delta: string) => void;
  complete: (id: string, result: SupportResult) => void;
  fail: (id: string, error: string) => void;
  cancel: (id: string) => void;
  reset: () => void;
}

const initial = () => ({
  open: false, input: "", messages: [] as SupportMessage[],
  requestId: null, status: "idle" as const, streamingText: "", error: null,
});

export const useSupportChatStore = create<SupportChatState>()(devtools((set) => ({
  ...initial(),
  setOpen: (open) => set({ open }),
  toggle: () => set((s) => ({ open: !s.open })),
  setInput: (input) => set({ input }),
  start: (requestId, prompt) => set((s) => ({
    requestId, status: "streaming", streamingText: "", error: null, input: "",
    messages: [...s.messages, { id: requestId, role: "user", content: prompt }],
  })),
  append: (id, delta) => set((s) => s.requestId === id && s.status === "streaming"
    ? { streamingText: s.streamingText + delta } : s),
  complete: (id, result) => set((s) => s.requestId === id && s.status === "streaming" ? {
    status: "idle", requestId: null, streamingText: "",
    messages: [...s.messages, { id: id + ":assistant", role: "assistant", content: result.content, citations: result.citations }],
  } : s),
  fail: (id, error) => set((s) => s.requestId === id && s.status === "streaming" ? { status: "failed", error, streamingText: "" } : s),
  cancel: (id) => set((s) => s.requestId === id && s.status === "streaming" ? { status: "idle", requestId: null, streamingText: "" } : s),
  reset: () => set(initial()),
}), { name: "SupportChatStore", enabled: process.env.NODE_ENV === "development" }));
