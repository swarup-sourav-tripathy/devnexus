"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";

import {
  Check,
  ChevronRight,
  CircleAlert,
  Code2,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Pencil,
  ShieldCheck,
  Sun,
} from "lucide-react";

import type { CommunityViewer } from "@/app/server/auth/community-viewer";
import { requestAccountPasswordReset } from "@/app/server/auth/actions";
import { useAuth } from "@/providers/auth-provider";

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
import { useToast } from "@/components/ui/use-toast";
import ProfileAvatar from "@/components/Profile/ProfileAvatar";
import { cn } from "@/lib/utils";

const themeOptions = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

type ThemeOption = (typeof themeOptions)[number]["value"];

const subscribeMounted = () => () => {};

// A small, static preview of the interface's color scheme.
// Explicit colors keep light and dark previews independent of the active theme.
function ThemeSample({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 overflow-hidden",
        dark ? "bg-[#0d1422]" : "bg-[#f8fafc]",
      )}
    >
      <div
        className={cn(
          "w-[23%] shrink-0 space-y-1 border-r p-1",
          dark
            ? "border-slate-700/70 bg-[#111827]"
            : "border-slate-200 bg-white",
        )}
      >
        <div className="h-2 w-2 rounded-sm bg-indigo-400" />
        <div
          className={cn(
            "h-1 w-full rounded-full",
            dark ? "bg-slate-600" : "bg-slate-300",
          )}
        />
        <div
          className={cn(
            "h-1 w-4/5 rounded-full",
            dark ? "bg-slate-700" : "bg-slate-200",
          )}
        />
      </div>

      <div className="min-w-0 flex-1 space-y-1 p-1.5">
        <div
          className={cn(
            "h-1.5 w-3/5 rounded-full",
            dark ? "bg-slate-300" : "bg-slate-700",
          )}
        />

        <div
          className={cn(
            "space-y-1 rounded-sm border p-1",
            dark
              ? "border-slate-700 bg-[#151c2c]"
              : "border-slate-200 bg-white",
          )}
        >
          <div
            className={cn(
              "h-1.5 w-3/4 rounded-full",
              dark ? "bg-slate-400" : "bg-slate-500",
            )}
          />
          <div
            className={cn(
              "h-1 w-full rounded-full",
              dark ? "bg-slate-700" : "bg-slate-200",
            )}
          />
          <div className="h-1 w-2/5 rounded-full bg-indigo-400/80" />
        </div>

        <div
          className={cn(
            "h-4 rounded-sm border",
            dark
              ? "border-slate-700 bg-[#151c2c]"
              : "border-slate-200 bg-white",
          )}
        />
      </div>
    </div>
  );
}

function ThemePreview({ value }: { value: ThemeOption }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-full overflow-hidden rounded-md border sm:h-20"
    >
      {value === "system" ? (
        <>
          <ThemeSample />
          <ThemeSample dark />
        </>
      ) : (
        <ThemeSample dark={value === "dark"} />
      )}
    </div>
  );
}

interface AccountSettingsProps {
  viewer: CommunityViewer;
}

export default function AccountSettings({
  viewer,
}: AccountSettingsProps) {
  const { user, isReady, signOut } = useAuth();
  const { toast } = useToast();
  const { theme, resolvedTheme, setTheme, forcedTheme } = useTheme();

  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );

  const [resetPending, setResetPending] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [signOutPending, setSignOutPending] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const pending = resetPending || signOutPending;
  const selectedTheme = forcedTheme ?? theme ?? "system";

  const emailVerified = Boolean(
    viewer.email &&
      user?.email_confirmed_at &&
      user.email?.trim().toLowerCase() ===
        viewer.email.trim().toLowerCase(),
  );

  async function handlePasswordReset() {
    if (pending || !viewer.email) return;

    setResetPending(true);

    try {
      const response = await requestAccountPasswordReset();

      if (!response.success) {
        toast({
          variant: "destructive",
          title: "Unable to request password reset",
          description: response.message,
        });
        return;
      }

      setResetOpen(false);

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
      // AuthProvider handles account cache, draft cleanup and navigation.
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
      <section className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-semibold tracking-tight">
          Settings
        </h1>
        <div
          role="status"
          className="grid gap-4 xl:grid-cols-2"
          aria-label="Loading account settings"
        >
          <div className="h-72 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-56 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-40 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-40 animate-pulse rounded-xl border bg-muted/40" />
          <span className="sr-only">Loading settings...</span>
        </div>
      </section>
    );
  }

  if (user?.id !== viewer.id) {
    return (
      <section className="mx-auto max-w-lg px-4 py-10">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <LockKeyhole className="h-8 w-8 text-muted-foreground" />
            <div className="space-y-1">
              <h1 className="font-semibold">Your session has changed</h1>
              <p className="text-sm text-muted-foreground">
                Sign in again to manage your account.
              </p>
            </div>
            <Button asChild>
              <Link href="/signin">Sign in</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, account security and appearance.
        </p>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden rounded-xl">
            <CardHeader className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <CardTitle className="text-lg tracking-tight">
                Account
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-0 px-5 pb-2 sm:px-6">
              <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/25 p-4">
                <ProfileAvatar
                  profile={viewer}
                  className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {viewer.displayName}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    @{viewer.username}
                  </p>
                </div>

                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link href="/profile/edit">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit profile
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-b py-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-[120px] flex-1">
                  <p className="text-sm font-medium">Email address</p>
                  <p className="mt-0.5 break-all text-sm text-muted-foreground">
                    {viewer.email || "No email available"}
                  </p>
                </div>

                {viewer.email && (
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                      emailVerified
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {emailVerified ? (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {emailVerified ? "Verified" : "Unverified"}
                  </span>
                )}
              </div>

              <Link
                href="/profile/edit#technology-interests"
                className="group flex items-center gap-3 rounded-md py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium transition-colors group-hover:text-primary">
                    Technology interests
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    Personalize your community feed.
                  </p>
                </div>

                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-safe:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </CardContent>
          </Card>

          <Card className="rounded-xl">
            <CardHeader className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <CardTitle className="text-lg tracking-tight">
                Security
              </CardTitle>
            </CardHeader>

            <CardContent className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium">Change password</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Receive a secure recovery link at your registered email.
                    </p>
                  </div>
                </div>

                <AlertDialog
                  open={resetOpen}
                  onOpenChange={(open) => {
                    if (!resetPending) setResetOpen(open);
                  }}
                >
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending || !viewer.email}
                      className="shrink-0 gap-2"
                    >
                      Reset password
                    </Button>
                  </AlertDialogTrigger>

                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Reset your password?</AlertDialogTitle>
                      <AlertDialogDescription className="break-words">
                        A password recovery link will be sent to{" "}
                        <span className="font-medium text-foreground">
                          {viewer.email}
                        </span>
                        . Your password will not change until you complete the recovery process.
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={resetPending}>
                        Cancel
                      </AlertDialogCancel>

                      <AlertDialogAction
                        disabled={resetPending}
                        className="gap-2"
                        onClick={(event) => {
                          event.preventDefault();
                          void handlePasswordReset();
                        }}
                      >
                        {resetPending && (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        )}
                        {resetPending ? "Sending..." : "Send recovery link"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              {!viewer.email && (
                <p className="mt-3 text-xs text-muted-foreground">
                  A registered email address is required for password recovery.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="rounded-xl">
            <CardHeader className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <CardTitle className="text-lg tracking-tight">
                Appearance
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
              <div>
                <p className="text-sm font-medium">Website theme</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {mounted && forcedTheme
                    ? "The theme is fixed on this page."
                    : mounted &&
                        selectedTheme === "system" &&
                        resolvedTheme
                      ? `System preference: ${resolvedTheme} mode.`
                      : "Choose a light, dark or system theme."}
                </p>
              </div>

              <div
                role="group"
                aria-label="Website theme"
                className="grid grid-cols-3 gap-2 sm:gap-3"
              >
                {themeOptions.map((option) => {
                  const Icon = option.icon;
                  const selected = mounted && selectedTheme === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      disabled={!mounted || Boolean(forcedTheme) || pending}
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        "group relative min-w-0 rounded-lg border p-1.5 text-left outline-none transition-colors sm:p-2",
                        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        "disabled:cursor-not-allowed disabled:opacity-60",
                        selected
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "bg-background hover:border-primary/40 hover:bg-muted/30",
                      )}
                    >
                      <ThemePreview value={option.value} />
                      <span className="mt-2 flex min-w-0 items-center gap-1.5">
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            selected ? "text-primary" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />

                        <span
                          className={cn(
                            "truncate text-xs font-medium",
                            selected ? "text-primary" : "text-foreground",
                          )}
                        >
                          {option.label}
                        </span>

                        {selected && (
                          <Check
                            className="ml-auto hidden h-3.5 w-3.5 shrink-0 text-primary sm:block"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl">
            <CardHeader className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <CardTitle className="text-lg tracking-tight">
                Session
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Sign out</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    End your session on this browser.
                  </p>
                </div>
              </div>

              <AlertDialog
                open={signOutOpen}
                onOpenChange={(open) => {
                  if (!signOutPending) setSignOutOpen(open);
                }}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    className="w-full gap-2 border-destructive/25 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Sign out of DevNexus?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Your session and locally stored drafts for this account
                      will be cleared from this browser.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={signOutPending}>
                      Cancel
                    </AlertDialogCancel>

                    <AlertDialogAction
                      disabled={signOutPending}
                      className="gap-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={(event) => {
                        event.preventDefault();
                        void handleSignOut();
                      }}
                    >
                      {signOutPending && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      {signOutPending ? "Signing out..." : "Sign out"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
