"use client";

import {
  useState,
  useSyncExternalStore,
} from "react";

import Link from "next/link";

import { useTheme } from "next-themes";

import {
  Mail,
  ShieldCheck,
  LockKeyhole,
  UserRound,
  Sun,
  Moon,
  Monitor,
  LogOut,
  Loader2,
  ChevronRight,
} from "lucide-react";

import type {
  CommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  requestAccountPasswordReset,
} from "@/app/server/auth/actions";

import {
  useAuth,
} from "@/providers/auth-provider";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import {
  useToast,
} from "@/components/ui/use-toast";

import ProfileAvatar from
  "@/components/Profile/ProfileAvatar";

const themeOptions = [
  {
    value: "light",
    label: "Light",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    icon: Monitor,
  },
] as const;

const subscribeMounted = () => () => {};

interface AccountSettingsProps {
  viewer: CommunityViewer;
}

export default function AccountSettings({
  viewer,
}: AccountSettingsProps) {
  const { user, isReady, signOut } = useAuth();

  const { toast } = useToast();

  const { theme, setTheme } = useTheme();

  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );

  const [resetPending, setResetPending] =
    useState(false);

  const [signOutPending, setSignOutPending] =
    useState(false);

  const [signOutOpen, setSignOutOpen] =
    useState(false);

  const pending =
    resetPending || signOutPending;

  async function handlePasswordReset() {
    if (pending) return;

    setResetPending(true);

    try {
      const response =
        await requestAccountPasswordReset();

      if (!response.success) {
        toast({
          variant: "destructive",

          title: "Unable to request password reset",

          description: response.message,
        });

        return;
      }

      toast({
        title: "Password recovery requested",

        description:
          "Check your registered email for the password recovery link.",
      });
    } catch {
      toast({
        variant: "destructive",

        title: "Unable to request password reset",

        description: "Please try again later.",
      });
    } finally {
      setResetPending(false);
    }
  }

  async function handleSignOut() {
    if (pending) return;

    setSignOutPending(true);

    try {
      await signOut();
    } catch {
      toast({
        variant: "destructive",

        title: "Unable to sign out",

        description: "Please try again.",
      });

      setSignOutPending(false);
    }
  }

  if (!isReady) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (user?.id !== viewer.id) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-8 text-center">
        <p>Your session has changed.</p>

        <Button asChild>
          <Link href="/signin">
            Sign in
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage your account, security and appearance.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Account
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              profile={viewer}
              className="h-16 w-16"
            />

            <div className="min-w-0">
              <p className="truncate font-semibold">
                {viewer.displayName}
              </p>

              <p className="truncate text-sm text-muted-foreground">
                @{viewer.username}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <div className="flex min-w-0 items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />

              <div className="min-w-0">
                <p className="text-sm font-medium">
                  Email address
                </p>

                <p className="break-all text-sm text-muted-foreground">
                  {viewer.email || "No email available"}
                </p>
              </div>
            </div>

            {viewer.email && (
              <span
                className="
                  inline-flex items-center gap-1
                  text-xs font-medium text-emerald-600
                  dark:text-emerald-400
                "
              >
                <ShieldCheck className="h-4 w-4" />

                Verified
              </span>
            )}
          </div>

          <Link
            href="/profile/edit"
            className="
              flex items-center justify-between
              gap-4 border-t pt-5
              hover:text-primary
            "
          >
            <div className="flex items-center gap-3">
              <UserRound className="h-5 w-5 shrink-0 text-muted-foreground" />

              <div>
                <p className="text-sm font-medium">
                  Public profile
                </p>

                <p className="text-xs text-muted-foreground">
                  Manage your bio, interests and social links.
                </p>
              </div>
            </div>

            <ChevronRight className="h-4 w-4 shrink-0" />
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Security
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-1 items-start gap-3">
              <LockKeyhole className="mt-1 h-5 w-5 shrink-0 text-muted-foreground" />

              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Change password
                </p>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Request a password recovery link at
                  your registered email address.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={pending || !viewer.email}
              onClick={() =>
                void handlePasswordReset()
              }
              className="gap-2"
            >
              {resetPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              {resetPending
                ? "Requesting..."
                : "Reset password"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Appearance
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium">
              Website theme
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Choose your preferred color scheme.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map((option) => {
              const Icon = option.icon;

              const selected =
                mounted &&
                theme === option.value;

              return (
                <Button
                  key={option.value}
                  type="button"
                  variant={
                    selected
                      ? "secondary"
                      : "outline"
                  }
                  disabled={!mounted || pending}
                  aria-pressed={selected}
                  onClick={() =>
                    setTheme(option.value)
                  }
                  className="
                    h-auto flex-col gap-2
                    py-4
                  "
                >
                  <Icon className="h-5 w-5" />

                  {option.label}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Session
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">
                Sign out
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Sign out of DevNexus on this browser.
              </p>
            </div>

            <AlertDialog
              open={signOutOpen}
              onOpenChange={(open) => {
                if (!signOutPending) {
                  setSignOutOpen(open);
                }
              }}
            >
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  disabled={pending}
                  className="
                    gap-2 text-destructive
                    hover:text-destructive
                  "
                >
                  <LogOut className="h-4 w-4" />

                  Sign out
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Sign out of DevNexus?
                  </AlertDialogTitle>

                  <AlertDialogDescription>
                    Your session and locally stored drafts
                    for this account will be cleared from
                    this browser.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel
                    disabled={signOutPending}
                  >
                    Cancel
                  </AlertDialogCancel>

                  <AlertDialogAction
                    disabled={signOutPending}
                    className="
                      gap-2 bg-destructive
                      text-destructive-foreground
                      hover:bg-destructive/90
                    "
                    onClick={(event) => {
                      event.preventDefault();

                      void handleSignOut();
                    }}
                  >
                    {signOutPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />

                        Signing out...
                      </>
                    ) : (
                      "Sign out"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
