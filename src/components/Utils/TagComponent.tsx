export default function TagComponent({
  tags,
}: {
  tags: string[];
}) {
  if (!tags.length) return null;

  return (
    <ul
      aria-label="Tags"
      className="flex flex-wrap gap-2"
    >
      {[...new Set(tags)].map((tag) => (
        <li
          key={tag}
          className="rounded-md border bg-muted/40
            px-2.5 py-1 text-xs font-medium
            text-muted-foreground"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
