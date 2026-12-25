"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import type { User } from "@supabase/supabase-js";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/utils/supabase/server";

import {
  emailSentSchema,
  emailOtpSchema,
  passwordUpdateSchema,
  signInSchema,
  signUpSchema,
} from "@/validation/schema.validation";

import { usernameSchema } from "@/validation/common.validation";
import {
  enqueueInitialProfileSync,
} from "@/app/server/jobs/profile-sync";
import {
  limitEmailAuth,
  limitPasswordUpdate,
} from "@/app/server/auth/auth-rate-limit";

// HELPER FUNCTIONS
function formString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

function validationMessage(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Invalid input";
}

function failure(message: string) {
  return {
    success: false as const,
    message,
  };
}

function isRateLimited(error: { status?: number; code?: string }) {
  return (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    error.code === "over_request_rate_limit"
  );
}


// PROFILE INITIALIZATION
async function ensureProfile(user: User) {
  if (!user.email_confirmed_at) {
    throw new Error("Email verification required");
  }

  const findProfile = async () => {
    const [profile] = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        displayName: profiles.displayName,
      })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    return profile;
  };

  const existingProfile = await findProfile();

  if (existingProfile) {
    return existingProfile;
  }

  // User metadata is untrusted input.
  const parsedUsername = usernameSchema.safeParse(user.user_metadata?.username);

  const fallbackUsername = `user_${user.id.replace(/-/g, "").slice(0, 25)}`;

  const preferredUsername = parsedUsername.success
    ? parsedUsername.data
    : fallbackUsername;

  const candidates = [
    preferredUsername,
    fallbackUsername,
    `user_${randomUUID().replace(/-/g, "").slice(0, 25)}`,
  ];

  for (const username of new Set(candidates)) {
    const profile = await db.transaction(async (tx) => {
      await tx
        .insert(profiles)
        .values({
          id: user.id,
          username,
          displayName: preferredUsername,
        })
        .onConflictDoNothing();

      const [createdOrExistingProfile] = await tx
        .select({
          id: profiles.id,
          username: profiles.username,
          displayName: profiles.displayName,
        })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      if (createdOrExistingProfile) {
        await enqueueInitialProfileSync(
          tx,
          createdOrExistingProfile.id,
        );
      }

      return createdOrExistingProfile;
    });

    if (profile) {
      return profile;
    }
  }

  throw new Error("Unable to initialize profile");
}

// COMPLETE AUTHENTICATION
async function completeAuthentication(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: User | null,
  message: string,
) {
  if (!user?.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    revalidatePath("/", "layout");

    return failure("Please verify your email first.");
  }

  try {
    const profile = await ensureProfile(user);

    revalidatePath("/", "layout");

    return {
      success: true as const,
      message,
      requiresEmailVerification: false as const,
      data: {
        id: user.id,
        email: user.email ?? null,
        username: profile.username,
        displayName: profile.displayName,
      },
    };
  } catch {
    // Do not leave the login flow reporting success
    // when the required application profile is missing.
    await supabase.auth.signOut({ scope: "local" });

    revalidatePath("/", "layout");

    return failure("Unable to initialize your profile. Please sign in again.");
  }
}


// SIGNUP
export async function signup(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    username: formString(formData, "username"),
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const { username, email, password } = parsed.data;

  const blocked = await limitEmailAuth(
    "signup",
    email,
  );

  if (blocked) return blocked;

  try {
    // Check public username availability.
    const [existingProfile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(sql`lower(${profiles.username}) = lower(${username})`)
      .limit(1);

    if (existingProfile) {
      return failure("Username is already taken.");
    }
  } catch {
    return failure("Unable to check username availability. Please try again.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
      },
    },
  });

  if (error) {
    if (isRateLimited(error)) {
      return failure("Too many requests. Please wait before trying again.");
    }

    // Avoid unnecessarily revealing existing accounts.
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return {
        success: true as const,
        requiresEmailVerification: true as const,
        message:
          "If your account is awaiting verification, check your email. Otherwise, sign in.",
        data: { email },
      };
    }

    return failure("Unable to register. Please try again.");
  }

  // Email confirmation must remain enabled in Supabase.
  if (data.session) {
    await supabase.auth.signOut({ scope: "local" });
    revalidatePath("/", "layout");

    return failure("Email verification is not configured correctly.");
  }

  return {
    success: true as const,
    requiresEmailVerification: true as const,
    message:
      "Check your email for the verification code. If you already have an account, please sign in.",
    data: {
      email,
    },
  };
}

// VERIFY SIGNUP EMAIL OTP
export async function verifyEmailOtp(formData: FormData) {
  const parsed = emailOtpSchema.safeParse({
    email: formString(formData, "email"),
    token: formString(formData, "token"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const blocked = await limitEmailAuth(
    "verifyOtp",
    parsed.data.email,
  );

  if (blocked) return blocked;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });

  if (error) {
    if (isRateLimited(error)) {
      return failure("Too many verification attempts. Please try again later.");
    }

    return failure("Invalid or expired verification code.");
  }

  if (!data.user || !data.session) {
    return failure("Unable to establish an authenticated session.");
  }

  return completeAuthentication(
    supabase,
    data.user,
    "Email verified successfully.",
  );
}

// RESEND SIGNUP OTP
export async function resendOtp(formData: FormData) {
  const parsed = emailSentSchema.safeParse({
    email: formString(formData, "email"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const blocked = await limitEmailAuth(
    "resendOtp",
    parsed.data.email,
  );

  if (blocked) return blocked;

  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
  });

  if (error) {
    if (isRateLimited(error)) {
      return failure("Please wait before requesting another OTP.");
    }

    if (error.code !== "user_not_found") {
      return failure(
        "Unable to request a verification code. Please try again.",
      );
    }
  }

  return {
    success: true as const,
    message: "If verification is pending, check your email for a new OTP.",
  };
}

// LOGIN
export async function login(formData: FormData) {
  const parsed = signInSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const blocked = await limitEmailAuth(
    "login",
    parsed.data.email,
  );

  if (blocked) return blocked;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (isRateLimited(error)) {
      return failure("Too many login attempts. Please try again later.");
    }

    if (error.code === "email_not_confirmed") {
      return failure("Please verify your email before signing in.");
    }

    return failure("Unable to sign in. Check your credentials.");
  }

  return completeAuthentication(supabase, data.user, "Login successful.");
}

// FORGOT PASSWORD
export async function resetPassword(formData: FormData) {
  const parsed = emailSentSchema.safeParse({
    email: formString(formData, "email"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const blocked = await limitEmailAuth(
    "resetPassword",
    parsed.data.email,
  );

  if (blocked) return blocked;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NODE_ENV !== "production"
      ? "http://localhost:3000"
      : undefined);

  if (!siteUrl) {
    return failure("Password recovery is not configured.");
  }

  let redirectTo: string;

  try {
    redirectTo = new URL("/auth/callback", siteUrl).toString();
  } catch {
    return failure("Password recovery is not configured.");
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo },
  );

  if (error) {
    if (isRateLimited(error)) {
      return failure("Too many reset requests. Please try again later.");
    }

    return failure(
      "Unable to process the password reset request. Please try again.",
    );
  }

  return {
    success: true as const,
    message:
      "If an account exists with this email, you will receive a password reset link.",
  };
}

// UPDATE PASSWORD
export async function updatePassword(formData: FormData) {
  const parsed = passwordUpdateSchema.safeParse({
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return failure(validationMessage(parsed.error));
  }

  const supabase = await createClient();

  // The recovery callback has already exchanged the code
  // and established the session.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email_confirmed_at) {
    return failure(
      "Your session is invalid or expired. Please request a new reset link.",
    );
  }

  const blocked = await limitPasswordUpdate(user.id);

  if (blocked) return blocked;

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return failure("Unable to update password. Please try again.");
  }

  // Sign out all sessions after password recovery.
  const { error: signOutError } = await supabase.auth.signOut({
    scope: "global",
  });

  revalidatePath("/", "layout");

  return {
    success: true as const,
    signedOut: !signOutError,
    message: signOutError
      ? "Password updated. Please sign out and sign in again."
      : "Password updated successfully. Please sign in again.",
  };
}

// LOGOUT
export async function logout() {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    return failure("Unable to sign out. Please try again.");
  }

  revalidatePath("/", "layout");

  return {
    success: true as const,
    message: "Logout successful.",
  };
}
