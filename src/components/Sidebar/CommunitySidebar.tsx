"use client";

import { useEffect } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import {
  motion,
  LayoutGroup,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";

import { useUIStore } from "@/store/ui.store";

import {
  getCommunityMenuList,
} from "@/lib/menu-list";

import { Button } from "@/components/ui/button";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Brand } from "@/components/branding/brand";
import { cn } from "@/lib/utils";
import { useChat } from "@/providers/chat-provider";

interface NavigationLinksProps {
  viewerId: string;
  collapsed?: boolean;
  navigationId: string;
  onNavigate?: () => void;
}

function NavigationLinks({
  viewerId,
  collapsed = false,
  navigationId,
  onNavigate,
}: NavigationLinksProps) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const chat = useChat();

  const unreadCount =
    chat.userId === viewerId
      ? chat.unreadCount
      : 0;

  const groups = getCommunityMenuList(
    pathname,
    viewerId,
  );

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={navigationId}>
        <TooltipProvider delayDuration={120}>
          <nav
            aria-label="Community navigation"
            className="space-y-6"
          >
            {groups.map((group) => (
              <div
                key={group.groupLabel}
                className="space-y-2"
              >
                <div className="flex h-5 items-center px-3">
                  <p
                    className={cn(
                      "text-[11px] font-semibold uppercase",
                      "tracking-widest text-muted-foreground",
                      collapsed && "sr-only",
                    )}
                  >
                    {group.groupLabel}
                  </p>

                  {collapsed && (
                    <div
                      aria-hidden="true"
                      className="h-px w-full bg-border"
                    />
                  )}
                </div>

                <ul className="space-y-1">
                  {group.menus.map((menu) => {
                    const Icon = menu.icon;
                    const showUnread =
                      menu.href === "/messages" &&
                      unreadCount > 0;

                    return (
                      <li key={menu.href}>
                        <Tooltip
                          open={
                            collapsed
                              ? undefined
                              : false
                          }
                        >
                          <TooltipTrigger asChild>
                            <Link
                              href={menu.href}
                              onClick={onNavigate}
                              aria-label={menu.label}
                              aria-current={
                                pathname === menu.href
                                  ? "page"
                                  : menu.active
                                    ? "location"
                                    : undefined
                              }
                              className={cn(
                                "relative isolate flex h-11",
                                "items-center overflow-hidden",
                                "rounded-xl px-1",
                                "text-sm font-medium",
                                "transition-colors duration-200",
                                "focus-visible:outline-none",
                                "focus-visible:ring-2",
                                "focus-visible:ring-inset",
                                "focus-visible:ring-ring",

                                collapsed
                                  ? "justify-center"
                                  : "gap-1",

                                menu.active
                                  ? "font-semibold text-primary"
                                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                              )}
                            >
                              {menu.active && (
                                <motion.span
                                  aria-hidden="true"
                                  layoutId={
                                    reduceMotion
                                      ? undefined
                                      : "active-navigation"
                                  }
                                  transition={{
                                    type: "spring",
                                    stiffness: 420,
                                    damping: 38,
                                  }}
                                  className="
                                    pointer-events-none
                                    absolute inset-0 -z-10
                                    rounded-xl bg-primary/10
                                    ring-1 ring-inset
                                    ring-primary/10
                                  "
                                >
                                  <span
                                    className="
                                      absolute inset-y-2 left-0
                                      w-[3px] rounded-r-full
                                      bg-primary
                                    "
                                  />
                                </motion.span>
                              )}

                              <span
                                className="
                                  flex h-10 w-10 shrink-0
                                  items-center justify-center
                                "
                              >
                                <Icon
                                  aria-hidden="true"
                                  className="h-[19px] w-[19px]"
                                />
                              </span>

                              {!collapsed && (
                                <span className="min-w-0 truncate pr-2">
                                  {menu.label}
                                </span>
                              )}

                              {showUnread && (
                                <span
                                  aria-label={`${unreadCount} unread messages`}
                                  className={cn(
                                    "flex min-w-5 items-center justify-center",
                                    "rounded-full bg-primary px-1.5 py-0.5",
                                    "text-[10px] font-semibold text-primary-foreground",
                                    collapsed
                                      ? "absolute right-0.5 top-0.5"
                                      : "ml-auto mr-2",
                                  )}
                                >
                                  {unreadCount > 99 ? "99+" : unreadCount}
                                </span>
                              )}
                            </Link>
                          </TooltipTrigger>

                          {collapsed && (
                            <TooltipContent
                              side="right"
                              sideOffset={12}
                            >
                              {menu.label}
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </TooltipProvider>
      </LayoutGroup>
    </MotionConfig>
  );
}

interface CommunitySidebarProps {
  viewerId: string;
}

// Desktop sidebar.
export default function CommunitySidebar({
  viewerId,
}: CommunitySidebarProps) {
  const sidebarOpen = useUIStore(
    (state) => state.sidebarOpen,
  );

  return (
    <aside
      id="community-sidebar"
      aria-label="Community sidebar"
      className={cn(
        "sticky top-16 hidden shrink-0 lg:block",
        "h-[calc(100dvh-4rem)]",
        "overflow-y-auto overflow-x-hidden",
        "border-r bg-card/40",
        "transition-[width] duration-300 ease-out",
        "motion-reduce:transition-none",

        sidebarOpen
          ? "w-[232px]"
          : "w-[68px]",
      )}
    >
      <div className="px-2 py-5">
        <NavigationLinks
          viewerId={viewerId}
          collapsed={!sidebarOpen}
          navigationId="desktop-community-navigation"
        />
      </div>
    </aside>
  );
}

// Desktop toggle.
export function DesktopSidebarToggle() {
  const sidebarOpen = useUIStore(
    (state) => state.sidebarOpen,
  );

  const toggleSidebar = useUIStore(
    (state) => state.toggleSidebar,
  );

  const label = sidebarOpen
    ? "Collapse sidebar"
    : "Expand sidebar";

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="
              hidden h-9 w-9 shrink-0
              rounded-lg lg:inline-flex
            "
            aria-controls="community-sidebar"
            aria-expanded={sidebarOpen}
            aria-label={label}
            onClick={toggleSidebar}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-5 w-5" />
            ) : (
              <PanelLeftOpen className="h-5 w-5" />
            )}
          </Button>
        </TooltipTrigger>

        <TooltipContent side="bottom">
          {label}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Mobile / tablet navigation.
export function MobileCommunitySidebar({
  viewerId,
}: CommunitySidebarProps) {
  const pathname = usePathname();

  const open = useUIStore(
    (state) => state.mobileSidebarOpen,
  );

  const setOpen = useUIStore(
    (state) => state.setMobileSidebarOpen,
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1024px)",
    );

    function handleResize() {
      if (media.matches) {
        setOpen(false);
      }
    }

    handleResize();

    media.addEventListener(
      "change",
      handleResize,
    );

    return () => {
      media.removeEventListener(
        "change",
        handleResize,
      );
    };
  }, [setOpen]);

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
    >
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          className="
            h-9 w-9 shrink-0
            rounded-lg lg:hidden
          "
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="
          flex h-dvh
          w-[min(18rem,calc(100vw_-_1rem))]
          max-w-none flex-col gap-0 p-0
          sm:max-w-[18rem]
        "
      >
        <SheetHeader
          className="
            border-b px-5 py-5
            text-left
          "
        >
          <SheetTitle className="sr-only">
            Community navigation
          </SheetTitle>

          <SheetDescription className="sr-only">
            Navigate between DevNexus community pages.
          </SheetDescription>

          <div className="flex">
            <Brand href="/home" />
          </div>
        </SheetHeader>

        <div
          className="
            min-h-0 flex-1
            overflow-y-auto px-3 py-5
          "
        >
          <NavigationLinks
            viewerId={viewerId}
            navigationId="mobile-community-navigation"
            onNavigate={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
