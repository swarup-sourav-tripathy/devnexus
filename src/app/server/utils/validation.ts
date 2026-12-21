import "server-only";

import { z } from "zod";
import { ApiError } from "./api-error";

export function validate<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown,
): z.output<S> {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApiError(
      400,
      result.error.issues[0]?.message ?? "Invalid input",
      "VALIDATION_ERROR",
      result.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    );
  }

  return result.data;
}

export async function validateBody<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new ApiError(
      400,
      "Invalid JSON body",
      "INVALID_JSON",
    );
  }

  return validate(schema, body);
}

export function validateQuery<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): z.output<S> {
  const params = new URL(request.url).searchParams;
  const input: Record<string, string> = Object.create(null);

  for (const [key, value] of params.entries()) {
    if (Object.hasOwn(input, key)) {
      throw new ApiError(
        400,
        `Duplicate query parameter: ${key}`,
        "INVALID_QUERY",
      );
    }

    input[key] = value;
  }

  return validate(schema, input);
}