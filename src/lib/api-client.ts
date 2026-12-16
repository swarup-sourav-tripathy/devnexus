import axios, { AxiosError, type AxiosRequestConfig } from "axios";

// Browser-to-Next.js HTTP client. Keep database and provider secrets server-side.
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Shared browser API client. All Axios service calls should use this instance. */
export const apiClient = axios.create({
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export function apiPath(path: string, params?: object): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  return query.size ? `${path}?${query}` : path;
}

export const idPath = (id: string) => encodeURIComponent(id);

function toApiError(error: unknown): unknown {
  if (error instanceof ApiError) return error;
  // Preserve Axios cancellation so TanStack Query can treat it as cancellation.
  if (axios.isCancel(error)) return error;
  if (!axios.isAxiosError(error)) {
    return new ApiError(
      0,
      error instanceof Error ? error.message : "Request failed",
      error,
    );
  }
  const body: unknown = error.response?.data;
  const message =
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
      ? body.message
      : error.message || "Request failed";
  return new ApiError(error.response?.status ?? 0, message, body);
}

apiClient.interceptors.request.use(
  (config) => {
    config.withCredentials = true;
    if (!config.headers.has("Accept")) {
      config.headers.set("Accept", "application/json");
    }
    return config;
  },
  (error: unknown) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);

export async function api<T>(
  path: string,
  options: AxiosRequestConfig = {},
): Promise<T> {
  const response = await apiClient.request<T>({ ...options, url: path });
  return response.data;
}

export function json(
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  data?: unknown,
): AxiosRequestConfig {
  return { method, ...(data === undefined ? {} : { data }) };
}

export function isAxiosError(error: unknown): error is AxiosError {
  return axios.isAxiosError(error);
}
