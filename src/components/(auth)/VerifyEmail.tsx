"use client";

import { useEffect, useState } from "react";
import type { z } from "zod";

import Link from "next/link";
import {
  Mail,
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

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { OtpInput } from "./OtpInput";

import {
  emailOtpSchema,
  emailSentSchema,
} from "@/validation/schema.validation";

import {
  verifyEmailOtp,
  resendOtp,
} from "@/app/server/auth/actions";

import {
  getVerificationEmail,
  rememberVerificationEmail,
  enterApplication,
} from "@/lib/auth-flow";

type VerifyEmailInput = z.infer<
  typeof emailOtpSchema
>;

export default function VerifyEmail() {
  const { toast } = useToast();

  const [resending, setResending] = useState(false);

  const form = useForm<VerifyEmailInput>({
    resolver: zodResolver(emailOtpSchema),
    defaultValues: {
      email: "",
      token: "",
    },
  });

  const { setValue } = form;

  useEffect(() => {
    const parsed = emailSentSchema.safeParse({
      email: getVerificationEmail(),
    });

    if (parsed.success) {
      setValue("email", parsed.data.email);
    }
  }, [setValue]);

  const pending =
    form.formState.isSubmitting || resending;

  async function onSubmit(
    values: VerifyEmailInput,
  ) {
    form.clearErrors("root");

    const formData = new FormData();

    formData.set("email", values.email);
    formData.set("token", values.token);

    try {
      const response = await verifyEmailOtp(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      enterApplication();
    } catch {
      form.setError("root", {
        message: "Unable to verify your email. Please try again.",
      });
    }
  }

  async function handleResend() {
    if (pending) return;

    form.clearErrors("root");

    const parsed = emailSentSchema.safeParse({
      email: form.getValues("email"),
    });

    if (!parsed.success) {
      form.setError("email", {
        message:
          parsed.error.issues[0]?.message ??
          "Enter a valid email address",
      });

      return;
    }

    setResending(true);

    const formData = new FormData();
    formData.set("email", parsed.data.email);

    try {
      const response = await resendOtp(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      rememberVerificationEmail(parsed.data.email);

      toast({
        title: "Verification email",
        description: response.message,
      });
    } catch {
      form.setError("root", {
        message: "Unable to resend the verification code.",
      });
    } finally {
      setResending(false);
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
          <Mail className="h-6 w-6" />
        </div>

        <CardTitle className="text-3xl font-bold tracking-tight">
          Verify your email
        </CardTitle>

        <CardDescription>
          Enter the verification code sent to your email
          address to activate your account.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
          >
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

            <FormField
              control={form.control}
              name="token"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification code</FormLabel>

                  <FormControl>
                    <OtpInput
                      {...field}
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
              disabled={pending}
              className="h-12 w-full rounded-xl font-semibold
                transition-all motion-safe:active:scale-[0.98]"
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify email"
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Didn&apos;t receive the code?
              <Button
                type="button"
                variant="link"
                disabled={pending}
                onClick={handleResend}
                className="px-1"
              >
                {resending ? "Sending..." : "Resend code"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-6">
        <Link
          href="/signin"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
