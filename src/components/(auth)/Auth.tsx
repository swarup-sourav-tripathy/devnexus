"use client";

import type { ReactNode } from "react";
import type { z } from "zod";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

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

import { useToast } from "@/components/ui/use-toast";

import {
  signInSchema,
  signUpSchema,
} from "@/validation/schema.validation";

import {
  login,
  signup,
} from "@/app/server/auth/actions";

import {
  rememberVerificationEmail,
  enterApplication,
} from "@/lib/auth-flow";

import { PasswordInput } from "./PasswordInput";
import GithubOAuthButton from "./GithubOAuthButton";

type SignInInput = z.infer<typeof signInSchema>;
type SignUpInput = z.infer<typeof signUpSchema>;

interface AuthProps {
  authType: "sign-up" | "sign-in";
  oauthError?: string;
}

function SubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="submit"
      className="h-12 w-full rounded-xl font-semibold
        shadow-sm transition-all
        motion-safe:active:scale-[0.98]"
      disabled={pending}
    >
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Please wait...
        </>
      ) : (
        children
      )}
    </Button>
  );
}

function FormError({
  message,
}: {
  message?: string;
}) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30
        bg-destructive/10 p-3 text-sm text-destructive
        dark:text-red-300"
    >
      {message}
    </p>
  );
}

// SIGN IN

function SignInForm() {
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const pending = form.formState.isSubmitting;

  async function onSubmit(values: SignInInput) {
    form.clearErrors("root");

    const formData = new FormData();

    formData.set("email", values.email);
    formData.set("password", values.password);

    try {
      const response = await login(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      enterApplication();
    } catch {
      form.setError("root", {
        message: "Unable to sign in. Please try again.",
      });
    }
  }

  return (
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
              <FormLabel>Email</FormLabel>

              <FormControl>
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  disabled={pending}
                  className="h-12 rounded-xl bg-background"
                />
              </FormControl>

              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Password</FormLabel>

                <Link
                  href="/forget-pwd"
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="h-12 rounded-xl bg-background"
                  disabled={pending}
                />
              </FormControl>

              <FormMessage />
            </FormItem>
          )}
        />

        <FormError
          message={form.formState.errors.root?.message}
        />

        <SubmitButton pending={pending}>
          Sign in
        </SubmitButton>

        <p className="text-center text-sm text-muted-foreground">
          Haven&apos;t verified your email?{" "}
          <Link
            href="/verify-email"
            onClick={() =>
              rememberVerificationEmail(form.getValues("email"))
            }
            className="font-medium text-primary hover:underline"
          >
            Verify email
          </Link>
        </p>
      </form>
    </Form>
  );
}

// SIGN UP

function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      displayName: "",
      username: "",
      email: "",
      password: "",
    },
  });

  const pending = form.formState.isSubmitting;

  async function onSubmit(values: SignUpInput) {
    form.clearErrors("root");

    const formData = new FormData();

    formData.set("displayName", values.displayName);
    formData.set("username", values.username);
    formData.set("email", values.email);
    formData.set("password", values.password);

    try {
      const response = await signup(formData);

      if (!response.success) {
        form.setError("root", {
          message: response.message,
        });

        return;
      }

      rememberVerificationEmail(values.email);

      toast({
        title: "Email verification",
        description: response.message,
      });

      router.replace("/verify-email");
    } catch {
      form.setError("root", {
        message: "Unable to create your account. Please try again.",
      });
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display name</FormLabel>

              <FormControl>
                <Input
                  {...field}
                  placeholder="Your full name"
                  autoComplete="name"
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
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>

              <FormControl>
                <Input
                  {...field}
                  placeholder="your_username"
                  autoComplete="username"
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
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>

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
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>

              <FormControl>
                <PasswordInput
                  {...field}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  className="h-12 rounded-xl bg-background"
                  disabled={pending}
                />
              </FormControl>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Use at least 8 characters, including an
                uppercase letter, lowercase letter, number and
                special character.
              </p>

              <FormMessage />
            </FormItem>
          )}
        />

        <FormError
          message={form.formState.errors.root?.message}
        />

        <SubmitButton pending={pending}>
          Create account
        </SubmitButton>
      </form>
    </Form>
  );
}

// SHARED AUTHENTICATION CARD

export default function Auth({
  authType,
  oauthError,
}: AuthProps) {
  const isSignup = authType === "sign-up";

  return (
    <Card
      className="w-full border-0
        bg-transparent shadow-none"
    >
      <CardHeader className="space-y-2 px-0">
        <CardTitle
          className="text-3xl font-bold
            tracking-tight sm:text-4xl"
        >
          {isSignup ? "Create your account" : "Welcome back"}
        </CardTitle>

        <CardDescription className="text-sm leading-relaxed">
          {isSignup
            ? "Join the DevNexus developer community."
            : "Sign in to your DevNexus workspace."}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0">
        {oauthError && (
          <div
            role="alert"
            className="mb-5 rounded-xl
              border border-destructive/30
              bg-destructive/5 p-3
              text-sm text-destructive"
          >
            {oauthError}
          </div>
        )}

        {isSignup ? <SignUpForm /> : <SignInForm />}
      </CardContent>

      <CardFooter
        className="flex flex-col
          gap-6 px-0 pt-2"
      >
        <GithubOAuthButton />

        <p className="text-center text-sm text-muted-foreground">
          {isSignup
            ? "Already have an account?"
            : "Don't have an account?"}{" "}

          <Link
            href={isSignup ? "/signin" : "/signup"}
            className="font-medium text-primary hover:underline"
          >
            {isSignup ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
