"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Home,
  UserRound,
  Settings,
  LogOut,
  Loader2,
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

interface NavbarProps {
  viewer: CommunityViewer;
}

export default function Navbar({
  viewer,
}: NavbarProps) {
  const { signOut } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);

  const initials = getInitials(
    viewer.displayName,
    viewer.username,
  );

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
      className="sticky top-0 z-40 border-b
        bg-background/95 backdrop-blur"
    >
      <div
        className="mx-auto flex max-w-screen-2xl flex-wrap
          items-center justify-between gap-3 px-4 py-3
          sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0"
      >
        <div className="flex min-w-0 items-center gap-2">
          <DesktopSidebarToggle />

          <MobileCommunitySidebar />

          <Brand href="/home" />
        </div>

        <div
          className="order-last w-full sm:order-none
            sm:mx-6 sm:max-w-lg sm:flex-1"
        >
          <GlobalSearch />
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <NotificationBell />

          <ModeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open account menu"
                className="relative h-10 w-10 rounded-full"
              >
                <Avatar className="h-10 w-10">
                  {viewer.avatarUrl && (
                    <AvatarImage
                      src={viewer.avatarUrl}
                      alt={viewer.displayName}
                    />
                  )}

                  <AvatarFallback
                    className="bg-primary/10
                      font-semibold text-primary"
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-64"
            >
              <DropdownMenuLabel>
                <div className="flex flex-col gap-1">
                  <p className="truncate font-semibold">
                    {viewer.displayName}
                  </p>

                  <p
                    className="truncate text-xs
                      font-normal text-muted-foreground"
                  >
                    @{viewer.username}
                  </p>

                  <p
                    className="truncate text-xs
                      font-normal text-muted-foreground"
                  >
                    {viewer.email}
                  </p>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem asChild>
                <Link
                  href="/home"
                  className="cursor-pointer"
                >
                  <Home className="mr-2 h-4 w-4" />
                  Home
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  href={`/users/${viewer.id}`}
                  className="cursor-pointer"
                >
                  <UserRound className="mr-2 h-4 w-4" />

                  My profile
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="mr-2 h-4 w-4" />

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
                className="cursor-pointer text-destructive
                  focus:text-destructive"
              >
                {loading ? (
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                  />
                ) : (
                  <LogOut className="mr-2 h-4 w-4" />
                )}

                {loading ? "Signing out..." : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
