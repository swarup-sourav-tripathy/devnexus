"use client";

import { useEffect } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { useUIStore } from "@/store/ui.store";
import { useAuth } from "@/providers/auth-provider";

import {
  getCommunityMenuList,
} from "@/lib/menu-list";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

interface NavigationLinksProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

function NavigationLinks({
  collapsed = false,
  onNavigate,
}: NavigationLinksProps) {
  const pathname = usePathname();

  const { user } = useAuth();

  const groups = getCommunityMenuList(
    pathname,
    user?.id,
  );

  return (
    <nav
      aria-label="Community navigation"
      className="space-y-6"
    >
      {groups.map((group) => (
        <div
          key={group.groupLabel}
          className="space-y-2"
        >
          {group.groupLabel && (
            <p
              className={cn(
                "px-3 text-xs font-semibold",
                "uppercase tracking-wider",
                "text-muted-foreground",
                collapsed && "sr-only",
              )}
            >
              {group.groupLabel}
            </p>
          )}

          <ul className="space-y-1">
            {group.menus.map((menu) => {
              const Icon = menu.icon;

              return (
                <li key={menu.href}>
                  <Link
                    href={menu.href}
                    onClick={onNavigate}
                    aria-label={
                      collapsed
                        ? menu.label
                        : undefined
                    }
                    aria-current={
                      menu.active
                        ? "page"
                        : undefined
                    }
                    title={
                      collapsed
                        ? menu.label
                        : undefined
                    }
                    className={cn(
                      "flex h-11 items-center",
                      "rounded-lg text-sm font-medium",
                      "transition-colors",
                      "focus-visible:outline-none",
                      "focus-visible:ring-2",
                      "focus-visible:ring-ring",

                      collapsed
                        ? "justify-center"
                        : "gap-3 px-3",

                      menu.active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0"
                    />

                    {!collapsed && (
                      <span className="truncate">
                        {menu.label}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// Desktop sidebar.

export default function CommunitySidebar() {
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
        "overflow-y-auto border-r bg-background",
        "transition-[width] duration-200",
        "motion-reduce:transition-none",

        sidebarOpen
          ? "w-60"
          : "w-16",
      )}
    >
      <div
        className={cn(
          "py-5",
          sidebarOpen ? "px-3" : "px-2",
        )}
      >
        <NavigationLinks
          collapsed={!sidebarOpen}
        />
      </div>
    </aside>
  );
}

// Navbar desktop toggle.

export function DesktopSidebarToggle() {
  const sidebarOpen = useUIStore(
    (state) => state.sidebarOpen,
  );

  const toggleSidebar = useUIStore(
    (state) => state.toggleSidebar,
  );

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="hidden shrink-0 lg:inline-flex"
      aria-controls="community-sidebar"
      aria-expanded={sidebarOpen}
      aria-label={
        sidebarOpen
          ? "Collapse sidebar"
          : "Expand sidebar"
      }
      onClick={toggleSidebar}
    >
      {sidebarOpen ? (
        <PanelLeftClose className="h-5 w-5" />
      ) : (
        <PanelLeftOpen className="h-5 w-5" />
      )}
    </Button>
  );
}

// Mobile / tablet navigation drawer.

export function MobileCommunitySidebar() {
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

    const handleResize = () => {
      if (media.matches) {
        setOpen(false);
      }
    };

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
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          className="shrink-0 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </DialogTrigger>

      <DialogContent
        className="
          left-0 top-0 flex h-dvh
          w-[min(18rem,calc(100vw_-_2rem))]
          max-w-none translate-x-0 translate-y-0
          flex-col gap-0 rounded-none
          border-y-0 border-l-0 p-0
          sm:rounded-none
          sm:max-w-[18rem]
          data-[state=open]:slide-in-from-left-full
          data-[state=closed]:slide-out-to-left-full
          data-[state=open]:slide-in-from-top-0
          data-[state=closed]:slide-out-to-top-0
        "
      >
        <DialogHeader className="border-b px-5 py-5 text-left">
          <DialogTitle>
            Navigation
          </DialogTitle>

          <DialogDescription className="sr-only">
            Navigate between DevNexus community pages.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <NavigationLinks
            onNavigate={() => setOpen(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
