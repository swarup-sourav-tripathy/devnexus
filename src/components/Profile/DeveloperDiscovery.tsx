"use client";

import {
  useState,
  useTransition,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Search,
  Loader2,
  X,
  Users,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

import {
  profileListQuerySchema,
} from "@/validation/user.validation";

import type {
  ProfileDiscoveryFilters,
} from "@/hooks/queries/useProfile";

import type {
  DeveloperDiscoveryMode,
} from "@/types/api";

import DeveloperList from "./DeveloperList";
import DeveloperRecommendations from "./DeveloperRecommendations";

const discoveryModes = [
  {
    value: "for-you",
    label: "For you",
    icon: Sparkles,
  },
  {
    value: "top-contributors",
    label: "Top contributors",
    icon: TrendingUp,
  },
  {
    value: "all",
    label: "All developers",
    icon: Users,
  },
] as const;

function DeveloperFilters({
  filters,
  pending,
  navigate,
}: {
  filters: ProfileDiscoveryFilters;
  pending: boolean;
  navigate: (href: string) => void;
}) {
  const [searchText, setSearchText] =
    useState(filters.q ?? "");

  const [tagText, setTagText] =
    useState(filters.tag ?? "");

  const [error, setError] = useState("");

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");

    const result = profileListQuerySchema.safeParse({
      q: searchText.trim() || undefined,
      tag: tagText.trim() || undefined,
    });

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
          "Invalid search filters",
      );

      return;
    }

    const params = new URLSearchParams({
      mode: "all",
    });

    if (result.data.q) {
      params.set("q", result.data.q);
    }

    if (result.data.tag) {
      params.set("tag", result.data.tag);
    }

    navigate(`/users?${params.toString()}`);
  }

  function clearFilters() {
    setSearchText("");
    setTagText("");
    setError("");

    if (filters.q || filters.tag) {
      navigate("/users?mode=all");
    }
  }

  return (
    <form
      onSubmit={handleSearch}
      className="space-y-4 rounded-xl border bg-card p-4 sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)_auto] lg:items-end">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="developer-search">
            Name or username
          </Label>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="developer-search"
              maxLength={80}
              disabled={pending}
              value={searchText}
              placeholder="Search developers..."
              className="h-10 pl-9"
              onChange={(event) => {
                setSearchText(event.target.value);
                setError("");
              }}
            />
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <Label htmlFor="developer-technology">
            Technology
          </Label>

          <Input
            id="developer-technology"
            maxLength={35}
            disabled={pending}
            value={tagText}
            placeholder="e.g. react"
            className="h-10"
            onChange={(event) => {
              setTagText(event.target.value);
              setError("");
            }}
          />
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="h-10 gap-2 sm:col-span-2 lg:col-span-1"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}

          Search
        </Button>
      </div>

      {(filters.q ||
        filters.tag ||
        searchText ||
        tagText) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {filters.q && (
              <span className="max-w-full break-all rounded-md border bg-muted/50 px-2.5 py-1 text-xs">
                Name: {filters.q}
              </span>
            )}

            {filters.tag && (
              <span className="max-w-full break-all rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                #{filters.tag}
              </span>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={clearFilters}
            className="gap-2 text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

export default function DeveloperDiscovery({
  filters,
  mode,
}: {
  filters: ProfileDiscoveryFilters;
  mode: DeveloperDiscoveryMode;
}) {
  const router = useRouter();

  const reducedMotion = useReducedMotion();

  const [pending, startTransition] =
    useTransition();

  function navigate(href: string) {
    startTransition(() => {
      router.push(href);
    });
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Developers
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Find developers through shared interests,
            contributions and community connections.
          </p>
        </div>

        <div className="hidden h-12 w-12 items-center justify-center rounded-xl border bg-primary/10 text-primary sm:flex">
          <Users className="h-6 w-6" />
        </div>
      </header>

      <Tabs
        value={mode}
        onValueChange={(value) => {
          if (
            value === "for-you" ||
            value === "top-contributors" ||
            value === "all"
          ) {
            navigate(`/users?mode=${value}`);
          }
        }}
      >
        <LayoutGroup id="developer-discovery-tabs">
          <TabsList className="grid h-auto min-h-12 w-full grid-cols-3 gap-1 p-1">
            {discoveryModes.map((item) => {
              const active = item.value === mode;
              const Icon = item.icon;

              return (
                <TabsTrigger
                  key={item.value}
                  value={item.value}
                  className="relative isolate flex min-h-10 items-center
                    gap-2 whitespace-normal rounded-md px-2 py-2
                    text-xs leading-tight sm:text-sm
                    data-[state=active]:bg-transparent
                    data-[state=active]:shadow-none"
                >
                  {active && (
                    <motion.span
                      layoutId="developer-active-mode"
                      initial={false}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 420,
                              damping: 38,
                            }
                      }
                      className="pointer-events-none absolute inset-0 -z-10
                        rounded-md bg-background shadow-sm"
                    />
                  )}

                  <Icon className="hidden h-4 w-4 shrink-0 sm:block" />

                  <span>{item.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </LayoutGroup>

        <TabsContent
          key={mode}
          value={mode}
          className="mt-5 space-y-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
        >
          {mode === "all" ? (
            <>
              <DeveloperFilters
                key={JSON.stringify([
                  filters.q ?? "",
                  filters.tag ?? "",
                ])}
                filters={filters}
                pending={pending}
                navigate={navigate}
              />

              <DeveloperList
                source={{
                  kind: "directory",
                  filters,
                }}
              />
            </>
          ) : (
            <DeveloperRecommendations
              key={mode}
              mode={mode}
            />
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
