"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Home,
  UserRound,
  Settings,
  LogOut,
  Loader2,
  FileText,
} from "lucide-react";

import type { CommunityViewer } from
  "@/app/server/auth/community-viewer";

import { Brand } from "@/components/branding/brand";
import { ModeToggle } from "@/components/mode-toggle";

import GlobalSearch from "./GlobalSearch";
import NotificationBell from "./NotificationBell";

import {
  DesktopSidebarToggle,
  MobileCommunitySidebar,
} from "@/components/Sidebar/CommunitySidebar";

import { Button } from "@/components/ui/button";

import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { getInitials } from "@/helper/getInitials";
import { cn } from "@/lib/utils";

interface NavbarProps {
  viewer: CommunityViewer;
}

function ViewerAvatar({
  viewer,
  className,
}: {
  viewer: CommunityViewer;
  className?: string;
}) {
  return (
    <Avatar className={cn("h-9 w-9", className)}>
      {viewer.avatarUrl && (
        <AvatarImage
          src={viewer.avatarUrl}
          alt={viewer.displayName}
        />
      )}

      <AvatarFallback
        className="
          bg-primary/10 font-semibold
          text-primary
        "
      >
        {getInitials(
          viewer.displayName,
          viewer.username,
        )}
      </AvatarFallback>
    </Avatar>
  );
}

export default function Navbar({
  viewer,
}: NavbarProps) {
  const { signOut } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;

    setLoading(true);

    try {
      await signOut();
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to sign out",
        description: "Please try again.",
      });

      setLoading(false);
    }
  }

  return (
    <header
      className="
        sticky top-0 z-40 border-b
        bg-background/95
        supports-[backdrop-filter]:bg-background/85
        supports-[backdrop-filter]:backdrop-blur-md
      "
    >
      <a
        href="#community-main"
        className="
          sr-only
          focus:not-sr-only
          focus:fixed focus:left-2 focus:top-2
          focus:z-50 focus:rounded-lg
          focus:bg-background focus:p-3
        "
      >
        Skip to content
      </a>

      <div
        className="
          mx-auto grid w-full max-w-[1800px]
          grid-cols-[minmax(0,1fr)_auto]
          items-center gap-x-2 gap-y-2
          px-3 py-2.5

          md:h-16
          md:grid-cols-[auto_minmax(0,1fr)_auto]
          md:gap-x-5 md:px-5 md:py-0
          lg:px-6
        "
      >
        {/* Brand and sidebar controls */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <DesktopSidebarToggle />

          <MobileCommunitySidebar
            viewerId={viewer.id}
          />

          <Brand
            href="/home"
            className="
              shrink-0
              [&>span:last-child]:sr-only
              min-[380px]:[&>span:last-child]:not-sr-only
            "
          />
        </div>

        {/* Global search */}
        <div
          className="
            col-span-2 col-start-1 row-start-2
            min-w-0 w-full

            md:col-span-1 md:col-start-2
            md:row-start-1 md:mx-auto
            md:max-w-xl
          "
        >
          <GlobalSearch />
        </div>

        {/* Account controls */}
        <div
          className="
            col-start-2 row-start-1
            flex shrink-0 items-center
            justify-end gap-1

            sm:gap-2
            md:col-start-3
          "
        >
          <NotificationBell />

          <ModeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open account menu"
                className="
                  h-10 w-10 rounded-full
                  p-0 transition-colors
                  hover:bg-primary/10
                  focus-visible:ring-2
                  focus-visible:ring-ring
                "
              >
                <ViewerAvatar viewer={viewer} />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={12}
              className="
                w-72
                max-w-[calc(100vw_-_1rem)]
                rounded-xl p-1.5
                shadow-xl
              "
            >
              <DropdownMenuLabel
                className="
                  flex items-center gap-3
                  px-3 py-3
                "
              >
                <ViewerAvatar
                  viewer={viewer}
                  className="h-11 w-11 shrink-0"
                />

                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-semibold">
                    {viewer.displayName}
                  </p>

                  <p className="truncate text-xs font-normal text-muted-foreground">
                    @{viewer.username}
                  </p>

                  <p className="truncate text-xs font-normal text-muted-foreground">
                    {viewer.email}
                  </p>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem asChild>
                <Link
                  href="/home"
                  className="cursor-pointer rounded-lg px-3 py-2.5"
                >
                  <Home className="mr-3 h-4 w-4 text-muted-foreground" />
                  Home
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  href={`/users/${viewer.id}`}
                  className="cursor-pointer rounded-lg px-3 py-2.5"
                >
                  <UserRound className="mr-3 h-4 w-4 text-muted-foreground" />
                  My profile
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  href="/my-content"
                  className="cursor-pointer rounded-lg px-3 py-2.5"
                >
                  <FileText className="mr-3 h-4 w-4 text-muted-foreground" />
                  My content
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  href="/settings"
                  className="cursor-pointer rounded-lg px-3 py-2.5"
                >
                  <Settings className="mr-3 h-4 w-4 text-muted-foreground" />
                  Settings
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                disabled={loading}
                onSelect={(event) => {
                  event.preventDefault();
                  void handleLogout();
                }}
                className="
                  cursor-pointer rounded-lg
                  px-3 py-2.5
                  text-destructive
                  focus:bg-destructive/10
                  focus:text-destructive
                "
              >
                {loading ? (
                  <Loader2 className="mr-3 h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="mr-3 h-4 w-4" />
                )}

                {loading
                  ? "Signing out..."
                  : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
