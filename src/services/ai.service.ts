import {
  api,
  apiClient,
  apiPath,
  ApiError,
  idPath,
  json,
} from "@/lib/api-client";
import {
  aiRequestSchema,
  supportRequestSchema,
} from "@/validation/ai.validation";
import {
  aiStreamEventSchema,
  supportStreamEventSchema,
} from "@/validation/ai-stream.validation";
import type {
  AIRequest,
  AIResult,
  CodeArtifact,
  Conversation,
  ExecutionResult,
  Message,
  Page,
  Pagination,
  Playground,
  SupportRequest,
  SupportResult,
} from "@/types/api";

export const getConversations = (
  params: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Conversation>>(apiPath("/api/ai/conversations", params), { signal });
export const getMessages = (
  id: string,
  params: Pagination = {},
  signal?: AbortSignal,
) =>
  api<Page<Message>>(
    apiPath(`/api/ai/conversations/${idPath(id)}/messages`, params),
    { signal },
  );
export const createConversation = (title: string) =>
  api<Conversation>("/api/ai/conversations", json("POST", { title }));
export const renameConversation = ({
  id,
  title,
}: {
  id: string;
  title: string;
}) =>
  api<Conversation>(
    `/api/ai/conversations/${idPath(id)}`,
    json("PATCH", { title }),
  );
export const deleteConversation = (id: string) =>
  api<void>(`/api/ai/conversations/${idPath(id)}`, json("DELETE"));

export const getPlaygrounds = (params: Pagination = {}, signal?: AbortSignal) =>
  api<Page<Playground>>(apiPath("/api/playgrounds", params), { signal });
export const getPlayground = (id: string, signal?: AbortSignal) =>
  api<Playground>(`/api/playgrounds/${idPath(id)}`, { signal });
export const savePlayground = ({
  id,
  ...input
}: {
  id?: string;
  title: string;
  artifact: CodeArtifact;
}) =>
  api<Playground>(
    id ? `/api/playgrounds/${idPath(id)}` : "/api/playgrounds",
    json(id ? "PATCH" : "POST", input),
  );
export const deletePlayground = (id: string) =>
  api<void>(`/api/playgrounds/${idPath(id)}`, json("DELETE"));
export const executeCode = (artifact: CodeArtifact, signal: AbortSignal) =>
  api<ExecutionResult>("/api/sandbox/execute", {
    ...json("POST", artifact),
    signal,
  });

// Both streaming endpoints use NDJSON. One complete JSON event per line.
interface StreamCallbacks {
  onDelta: (text: string) => void;
  onStatus?: (text: string) => void;
}

async function stream<T>(
  path: string,
  input: unknown,
  validateInput: (input: unknown) => unknown,
  eventSchema: typeof aiStreamEventSchema | typeof supportStreamEventSchema,
  callbacks: StreamCallbacks,
  signal: AbortSignal,
): Promise<T> {
  const payload = validateInput(input);
  let buffer = "";
  let result: T | undefined;
  let parseError: unknown;
  let processedLength = 0;
  const consume = (line: string) => {
    if (!line.trim()) return;
    const event = eventSchema.parse(JSON.parse(line));
    switch (event.type) {
      case "delta":
        callbacks.onDelta(event.text);
        break;
      case "status":
        callbacks.onStatus?.(event.text);
        break;
      case "done":
        // The selected stream schema validates the endpoint-specific result.
        result = event.result as T;
        break;
      case "error":
        throw new Error(event.message);
      default:
        throw new Error("Unknown stream event");
    }
  };
  const response = await apiClient.post<string>(path, payload, {
    signal,
    headers: { Accept: "application/x-ndjson" },
    responseType: "text",
    onDownloadProgress: ({ event }) => {
      try {
        const text = (event.currentTarget as XMLHttpRequest | null)
          ?.responseText;
        if (typeof text !== "string" || text.length <= processedLength) return;
        const chunk = text.slice(processedLength);
        processedLength = text.length;
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          consume(line);
          if (result !== undefined) break;
        }
      } catch (error) {
        parseError = error;
      }
    },
  });
  const contentType = response.headers["content-type"];

  if (
    typeof contentType !== "string" ||
    !contentType.includes("application/x-ndjson")
  ) {
    throw new Error("Expected an NDJSON stream");
  }
  if (parseError) throw parseError;
  if (
    typeof response.data === "string" &&
    response.data.length > processedLength
  ) {
    buffer += response.data.slice(processedLength);
  }
  if (result === undefined) {
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      consume(line);
      if (result !== undefined) break;
    }
    if (result === undefined) consume(buffer);
  }
  if (result === undefined)
    throw new Error("Stream ended without a final result");
  return result;
}

export const streamAI = (
  input: AIRequest,
  cb: StreamCallbacks,
  signal: AbortSignal,
) =>
  stream<AIResult>(
    "/api/ai/chat",
    input,
    aiRequestSchema.parse,
    aiStreamEventSchema,
    cb,
    signal,
  );
export const streamSupport = (
  input: SupportRequest,
  cb: StreamCallbacks,
  signal: AbortSignal,
) =>
  stream<SupportResult>(
    "/api/support/chat",
    input,
    supportRequestSchema.parse,
    supportStreamEventSchema,
    cb,
    signal,
  );
