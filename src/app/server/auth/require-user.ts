import "server-only";

import { createClient } from "@/utils/supabase/server";
import { ApiError } from "../utils/api-error";

export async function requireUser() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    if (
      error.name !== "AuthSessionMissingError" &&
      (!error.status || error.status >= 500 || error.status === 429)
    ) {
      throw new ApiError(
        503,
        "Authentication service unavailable",
        "AUTH_UNAVAILABLE",
      );
    }

    throw new ApiError(
      401,
      "Authentication required",
      "UNAUTHORIZED",
    );
  }

  if (!user) {
    throw new ApiError(
      401,
      "Authentication required",
      "UNAUTHORIZED",
    );
  }

  if (!user.email_confirmed_at) {
    throw new ApiError(
      403,
      "Please verify your email",
      "EMAIL_NOT_VERIFIED",
    );
  }

  return user;
}