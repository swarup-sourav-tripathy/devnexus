import { getCommunityViewer } from
  "@/app/server/auth/community-viewer";

import { searchSchema } from
  "@/validation/search.validation";

import SearchResults from
  "@/components/Search/SearchResults";

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

export default async function SearchPage({
  searchParams,
}: SearchPageProps) {
  await getCommunityViewer();

  const { q } = await searchParams;

  if (!q) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-bold">Search</h1>

        <p className="mt-3 text-muted-foreground">
          Search for doubts, discussions and suggestions.
        </p>
      </section>
    );
  }

  const parsed = searchSchema.safeParse({
    q,
    mode: "keyword",
  });

  if (!parsed.success) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-bold">Search</h1>

        <p role="alert" className="mt-3 text-destructive">
          {parsed.error.issues[0]?.message ??
            "Invalid search query"}
        </p>
      </section>
    );
  }

  return (
    <SearchResults
      key={parsed.data.q}
      query={parsed.data.q}
    />
  );
}
