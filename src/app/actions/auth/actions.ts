"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import {
  emailSentSchema,
  passwordUpdateSchema,
  signInSchema,
  signUpSchema,
} from "@/validation/schema.validation";

function formString(formData: FormData, key: string): unknown {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function validationMessage(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Invalid input";
}

export async function login(formData: FormData) {
  const parsed = signInSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });
  if (!parsed.success) return { success: false, message: validationMessage(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true, message: "Login successful", data: data.user };
}

export async function signup(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    username: formString(formData, "username"),
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });
  if (!parsed.success) return { success: false, message: validationMessage(parsed.error) };
  const supabase = await createClient();
  const dataUser = {
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        username: parsed.data.username,
      },
    },
  };

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp(
    dataUser
  );

  if (signUpError) {
    return { success: false, message: signUpError.message };
  }

  revalidatePath("/", "layout");
  return { success: true, message: "Signup successful", data: signUpData.user };
}

export async function resetPassword(formData: FormData) {
  const parsed = emailSentSchema.safeParse({ email: formString(formData, "email") });
  if (!parsed.success) return { success: false, message: validationMessage(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/update-pwd`,
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  revalidatePath("/", "layout");
  return { success: true, message: "Email sent successfully" };
}

export async function updatePassword(formData: FormData) {
  const parsed = passwordUpdateSchema.safeParse({
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  const code = formString(formData, "code");
  if (!parsed.success) return { success: false, message: validationMessage(parsed.error) };
  if (typeof code !== "string" || code.length === 0) {
    return { success: false, message: "Password reset code is required" };
  }
  const supabase = await createClient();

  const { error: exchangeError, data: sessionData } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return { success: false, message: exchangeError.message };
  }

  if (!sessionData || !sessionData.session.access_token) {
    return { success: false, message: "Failed to establish a session." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/", "layout");

  await supabase.auth.signOut();

  return { success: true, message: "Password update successful." };
}

export async function logout() {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut();
  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: "Logout Successful" };
}
