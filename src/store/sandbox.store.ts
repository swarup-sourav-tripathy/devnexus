"use client";

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { CodeArtifact, ExecutionResult } from "@/types/api";

interface SandboxState {
  files: Record<string, string>;
  activeFile: string | null;
  language: string;
  entryFile: string | null;
  previewOpen: boolean;
  runId: string | null;
  status: "idle" | "running" | "completed" | "failed" | "cancelled";
  output: ExecutionResult | null;
  error: string | null;
  loadArtifact: (artifact: CodeArtifact) => void;
  setFile: (path: string, content: string) => void;
  removeFile: (path: string) => void;
  setActiveFile: (path: string) => void;
  setPreviewOpen: (open: boolean) => void;
  startRun: (id: string) => void;
  completeRun: (id: string, output: ExecutionResult) => void;
  failRun: (id: string, error: string) => void;
  cancelRun: (id: string) => void;
  reset: () => void;
}

const initial = () => ({
  files: {} as Record<string, string>, activeFile: null, language: "javascript",
  entryFile: null, previewOpen: false, runId: null, status: "idle" as const,
  output: null, error: null,
});

export const useSandboxStore = create<SandboxState>()(devtools((set) => ({
  ...initial(),
  loadArtifact: (artifact) => set({
    ...initial(), files: { ...artifact.files }, language: artifact.language,
    entryFile: Object.prototype.hasOwnProperty.call(artifact.files, artifact.entryFile) ? artifact.entryFile : null,
    activeFile: Object.prototype.hasOwnProperty.call(artifact.files, artifact.entryFile) ? artifact.entryFile : Object.keys(artifact.files)[0] ?? null,
    previewOpen: true,
  }),
  setFile: (path, content) => set((s) => ({
    files: { ...s.files, [path]: content }, activeFile: s.activeFile ?? path,
    entryFile: s.entryFile ?? path,
  })),
  removeFile: (path) => set((s) => {
    const files = { ...s.files };
    delete files[path];
    const fallback = Object.keys(files)[0] ?? null;
    return { files, activeFile: s.activeFile === path ? fallback : s.activeFile,
      entryFile: s.entryFile === path ? fallback : s.entryFile };
  }),
  setActiveFile: (path) => set((s) => Object.prototype.hasOwnProperty.call(s.files, path) ? { activeFile: path } : s),
  setPreviewOpen: (previewOpen) => set({ previewOpen }),
  startRun: (runId) => set({ runId, status: "running", output: null, error: null }),
  completeRun: (id, output) => set((s) => s.runId === id && s.status === "running" ? { status: "completed", output } : s),
  failRun: (id, error) => set((s) => s.runId === id && s.status === "running" ? { status: "failed", error } : s),
  cancelRun: (id) => set((s) => s.runId === id && s.status === "running" ? { status: "cancelled" } : s),
  reset: () => set(initial()),
}), { name: "SandboxStore", enabled: process.env.NODE_ENV === "development" }));
