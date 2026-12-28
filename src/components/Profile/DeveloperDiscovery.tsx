"use client";

import {
  useState,
  useTransition,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Search,
  Loader2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsList,
  TabsTrigger,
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
import DeveloperRecommendations from
  "./DeveloperRecommendations";

export default function DeveloperDiscovery({
  filters,
  mode,
}: {
  filters: ProfileDiscoveryFilters;
  mode: DeveloperDiscoveryMode;
}) {
  const router = useRouter();

  const [pending, startTransition] =
    useTransition();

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

    const result =
      profileListQuerySchema.safeParse({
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

    const params = new URLSearchParams();

    params.set("mode", "all");

    if (result.data.q) {
      params.set("q", result.data.q);
    }

    if (result.data.tag) {
      params.set("tag", result.data.tag);
    }

    const href = params.size
      ? `/users?${params.toString()}`
      : "/users";

    startTransition(() => {
      router.push(href);
    });
  }

  function clearFilters() {
    setSearchText("");
    setTagText("");
    setError("");

    if (filters.q || filters.tag) {
      startTransition(() => {
        router.push("/users?mode=all");
      });
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Developers
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Discover developers with similar technology interests.
        </p>
      </div>

      <Tabs
        value={mode}
        onValueChange={(value) => {
          if (
            value === "for-you" ||
            value === "top-contributors" ||
            value === "all"
          ) {
            startTransition(() => {
              router.push(`/users?mode=${value}`);
            });
          }
        }}
      >
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="for-you">
            For you
          </TabsTrigger>

          <TabsTrigger value="top-contributors">
            Top contributors
          </TabsTrigger>

          <TabsTrigger value="all">
            All developers
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {mode === "all" ? (
        <>
          <form
            onSubmit={handleSearch}
            className="space-y-4 rounded-xl border bg-card p-4"
          >
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="developer-search">
              Name or username
            </Label>

            <Input
              id="developer-search"
              maxLength={80}
              disabled={pending}
              value={searchText}
              placeholder="Search developers..."
              onChange={(event) => {
                setSearchText(event.target.value);
                setError("");
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="developer-technology">
              Technology
            </Label>

            <Input
              id="developer-technology"
              maxLength={35}
              disabled={pending}
              value={tagText}
              placeholder="e.g. react, python"
              onChange={(event) => {
                setTagText(event.target.value);
                setError("");
              }}
            />
          </div>

          <Button
            type="submit"
            disabled={pending}
            className="gap-2"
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
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={clearFilters}
            className="gap-2"
          >
            <X className="h-4 w-4" />

            Clear filters
          </Button>
        )}

        {error && (
          <p
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
          </form>

          {(filters.q || filters.tag) && (
            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          {filters.q && (
            <span>
              Name: {filters.q}
            </span>
          )}

          {filters.tag && (
            <span className="font-medium text-primary">
              #{filters.tag}
            </span>
          )}
            </div>
          )}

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
    </section>
  );
}
