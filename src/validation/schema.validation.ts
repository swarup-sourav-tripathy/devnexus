import { z } from "zod";
import {
  emailSchema,
  usernameSchema,
  displayNameSchema,
} from "./common.validation";

// New passwords only. Preserve the requested eight-character/complexity
// policy and align it with the Supabase Auth dashboard configuration.
export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[0-9]/, "Include a number")
  .regex(/[^a-zA-Z0-9\s]/, "Include a special character");

// Do not apply new-password complexity rules to existing users at sign-in.
// Never trim or transform a password.
export const signInSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password is required"),
  })
  .strict();

export const signUpSchema = z
  .object({
    displayName: displayNameSchema,
    username: usernameSchema,
    email: emailSchema,
    password: newPasswordSchema,
  })
  .strict();

// Optional form variant for a signup screen that includes a confirm field.
export const signUpWithConfirmationSchema = signUpSchema
  .extend({
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const passwordUpdateSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .strict()
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const emailSentSchema = z.object({ email: emailSchema }).strict();
export const forgotPasswordSchema = emailSentSchema;
export const resendVerificationSchema = emailSentSchema;

export const changeEmailSchema = z.object({ email: emailSchema }).strict();

// For an optional six-digit email code input, not token_hash URLs.
export const emailOtpSchema = z
  .object({
    email: emailSchema,
    token: z.string().regex(/^\d{6}$/, "Enter the six-digit verification code"),
  })
  .strict();

export type EmailOtpInput = z.infer<typeof emailOtpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignUpWithConfirmationInput = z.infer<
  typeof signUpWithConfirmationSchema
>;
export type PasswordUpdateInput = z.infer<typeof passwordUpdateSchema>;
export type EmailSentInput = z.infer<typeof emailSentSchema>;

// Keep imports from the existing login/registration/reset components working.
export const passwordUpdateScema = passwordUpdateSchema;
export type signInSchemaType = SignInInput;
export type signUpSchemaType = SignUpInput;
export type passwordUpdateScemaType = PasswordUpdateInput;
export type emailSentSchemaType = EmailSentInput;
