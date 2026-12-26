"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function GlobalSearch() {
  const router = useRouter();

  const [query, setQuery] = useState("");

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = query.trim();

    if (!value) return;

    const params = new URLSearchParams({
      q: value,
    });

    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      role="search"
      className="relative w-full"
    >
      <Input
        type="search"
        name="q"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search the community..."
        aria-label="Search the community"
        maxLength={500}
        className="h-10 bg-muted/40 pr-12"
      />

      <Button
        type="submit"
        size="icon"
        variant="ghost"
        disabled={!query.trim()}
        aria-label="Search"
        className="absolute right-1 top-1 h-8 w-8"
      >
        <Search className="h-4 w-4" />
      </Button>
    </form>
  );
}
