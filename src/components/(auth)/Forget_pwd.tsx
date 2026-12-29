"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Mail,
  Loader2,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";

import {
  forgotPasswordSchema,
  type EmailSentInput,
} from "@/validation/schema.validation";

import { resetPassword } from "@/app/server/auth/actions";

interface ForgetPwdProps {
  invalidLink?: boolean;
}

export default function ForgetPwd({
  invalidLink = false,
}: ForgetPwdProps) {
  const [sentMessage, setSentMessage] =
    useState<string | null>(null);

  const form = useForm<EmailSentInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const pending = form.formState.isSubmitting;

  async function onSubmit(values: EmailSentInput) {
    form.clearErrors("root");

    const formData = new FormData();
    formData.set("email", values.email);

    try {
      const response = await resetPassword(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      setSentMessage(response.message);
    } catch {
      form.setError("root", {
        message:
          "Unable to process your request. Please try again.",
      });
    }
  }

  return (
    <Card className="w-full border-0 bg-transparent shadow-none">
      <CardHeader className="space-y-3 px-0">
        <div
          className="flex h-14 w-14 items-center
            justify-center rounded-2xl border
            border-primary/20 bg-primary/10
            text-primary"
        >
          {sentMessage ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : (
            <Mail className="h-6 w-6" />
          )}
        </div>

        <CardTitle className="text-3xl font-bold tracking-tight">
          {sentMessage
            ? "Check your email"
            : "Forgot your password?"}
        </CardTitle>

        <CardDescription>
          {sentMessage ??
            "Enter your registered email address to request a password reset link."}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0">
        {sentMessage ? (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setSentMessage(null);
              form.reset();
            }}
          >
            Use another email
          </Button>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5"
              noValidate
            >
              {invalidLink && (
                <p
                  role="alert"
                  className="rounded-md bg-destructive/10
                    p-3 text-sm text-destructive
                    dark:text-red-300"
                >
                  Your recovery link is invalid or expired.
                  Please request a new one.
                </p>
              )}

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email address</FormLabel>

                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="h-12 rounded-xl bg-background"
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
                className="h-12 w-full rounded-xl font-semibold
                  transition-all motion-safe:active:scale-[0.98]"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>

      <CardFooter className="justify-center border-t pt-6">
        <Link
          href="/signin"
          className="inline-flex items-center gap-2
            text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
