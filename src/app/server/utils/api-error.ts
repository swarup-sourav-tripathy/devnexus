import "server-only";

import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "API_ERROR",
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiResponse<T>(
  data: T,
  status = 200,
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return apiResponse(
      {
        message: error.message,
        code: error.code,
        ...(error.details !== undefined
          ? { details: error.details }
          : {}),
      },
      error.status,
    );
  }

  // Avoid logging request bodies, credentials or DB parameters.
  console.error(
    "Unhandled API error:",
    error instanceof Error ? error.name : "Unknown error",
  );

  return apiResponse(
    {
      message: "Internal server error",
      code: "INTERNAL_SERVER_ERROR",
    },
    500,
  );
}