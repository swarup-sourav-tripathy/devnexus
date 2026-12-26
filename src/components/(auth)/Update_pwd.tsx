"use client";

import { useState } from "react";
import {
  LockKeyhole,
  Loader2,
} from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import {
  passwordUpdateSchema,
  type PasswordUpdateInput,
} from "@/validation/schema.validation";

import {
  updatePassword,
  logout,
} from "@/app/server/auth/actions";

import { clearVerificationEmail } from "@/lib/auth-flow";
import { PasswordInput } from "./PasswordInput";

export default function UpdatePwd() {
  const [completedMessage, setCompletedMessage] =
    useState<string | null>(null);

  const [signOutPending, setSignOutPending] =
    useState(false);

  const [signOutError, setSignOutError] =
    useState("");

  const form = useForm<PasswordUpdateInput>({
    resolver: zodResolver(passwordUpdateSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const pending = form.formState.isSubmitting;

  async function onSubmit(values: PasswordUpdateInput) {
    form.clearErrors("root");

    const formData = new FormData();

    formData.set("password", values.password);
    formData.set(
      "confirmPassword",
      values.confirmPassword,
    );

    try {
      const response = await updatePassword(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      form.reset();
      clearVerificationEmail();

      if (response.signedOut) {
        window.location.replace("/signin");

        return;
      }

      // Password was updated, but the global sign-out failed.
      setCompletedMessage(response.message);
    } catch {
      form.setError("root", {
        message:
          "Unable to update your password. Please try again.",
      });
    }
  }

  async function handleSignOut() {
    setSignOutPending(true);
    setSignOutError("");

    try {
      const response = await logout();

      if (!response.success) {
        setSignOutError(response.message);

        return;
      }

      window.location.replace("/signin");
    } catch {
      setSignOutError(
        "Unable to sign out. Please try again.",
      );
    } finally {
      setSignOutPending(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-3">
        <div
          className="flex h-12 w-12 items-center
            justify-center rounded-xl bg-accent
            text-accent-foreground"
        >
          <LockKeyhole className="h-6 w-6" />
        </div>

        <CardTitle className="text-2xl font-bold tracking-tight">
          {completedMessage
            ? "Password updated"
            : "Set a new password"}
        </CardTitle>

        <CardDescription>
          {completedMessage ??
            "Choose a new password for your DevNexus account."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {completedMessage ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              We couldn't confirm sign-out from all sessions.
              You can still sign out from this browser.
            </p>

            {signOutError && (
              <p role="alert" className="text-sm text-destructive">
                {signOutError}
              </p>
            )}

            <Button
              type="button"
              onClick={handleSignOut}
              disabled={signOutPending}
              className="w-full"
            >
              {signOutPending
                ? "Signing out..."
                : "Sign out and continue"}
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5"
              noValidate
            >
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New password</FormLabel>

                    <FormControl>
                      <PasswordInput
                        {...field}
                        placeholder="Enter new password"
                        autoComplete="new-password"
                        className="h-11"
                        disabled={pending}
                      />
                    </FormControl>

                    <p className="text-xs text-muted-foreground">
                      At least 8 characters, including uppercase
                      and lowercase letters, a number and a
                      special character.
                    </p>

                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm password</FormLabel>

                    <FormControl>
                      <PasswordInput
                        {...field}
                        placeholder="Confirm your password"
                        autoComplete="new-password"
                        className="h-11"
                        disabled={pending}
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.formState.errors.root?.message && (
                <p
                  role="alert"
                  className="rounded-md bg-destructive/10
                    p-3 text-sm text-destructive
                    dark:text-red-300"
                >
                  {form.formState.errors.root.message}
                </p>
              )}

              <Button
                type="submit"
                className="h-11 w-full"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update password"
                )}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}
