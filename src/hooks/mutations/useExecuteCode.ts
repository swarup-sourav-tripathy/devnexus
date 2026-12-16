"use client";

import { useApiMutation } from "@/hooks/query-helpers";
import { executeCode } from "@/services/ai.service";
import {
  startRequest,
  finishRequest,
  cancelRequest,
} from "@/services/request-registry";
import { useSandboxStore } from "@/store/sandbox.store";
import type { CodeArtifact } from "@/types/api";

export function cancelExecution() {
  const s = useSandboxStore.getState();
  if (s.runId) {
    cancelRequest(s.runId);
    s.cancelRun(s.runId);
  }
}
export function useExecuteCode() {
  return useApiMutation(
    async (artifact: CodeArtifact) => {
      if (useSandboxStore.getState().status === "running")
        throw new Error("Execution already running");
      const id = crypto.randomUUID();
      const controller = startRequest(id);
      useSandboxStore.getState().startRun(id);
      try {
        const result = await executeCode(artifact, controller.signal);
        useSandboxStore.getState().completeRun(id, result);
        return result;
      } catch (error) {
        if (controller.signal.aborted) useSandboxStore.getState().cancelRun(id);
        else
          useSandboxStore
            .getState()
            .failRun(
              id,
              error instanceof Error ? error.message : "Execution failed",
            );
        throw error;
      } finally {
        finishRequest(id, controller);
      }
    },
    ["usage"],
  );
}
