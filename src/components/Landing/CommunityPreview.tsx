"use client";

import {
  Bookmark,
  Braces,
  ChevronUp,
  CircleHelp,
  Code,
  Heart,
  Lightbulb,
  MessageSquare,
  MessagesSquare,
  Tag,
} from "lucide-react";
import { m, useReducedMotion } from "framer-motion";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const examples = [
  {
    id: "doubt",
    label: "Doubt",
    icon: CircleHelp,
    title: "Why does useEffect run twice in development?",
    description:
      "Is this related to Strict Mode, and how should I handle effect cleanup?",
    tags: ["React", "JavaScript"],
    author: "Alex",
    initials: "A",
    code: 'useEffect(() => {\n  const cleanup = subscribe();\n  return cleanup;\n}, []);',
    reply: "Strict Mode runs an extra setup and cleanup cycle in development to help identify missing cleanup.",
    replyLabel: "Example answer",
  },
  {
    id: "discussion",
    label: "Discussion",
    icon: MessagesSquare,
    title: "How do you design reliable background jobs?",
    description:
      "I'm exploring the transactional outbox pattern to keep the database and activity feed in sync.",
    tags: ["PostgreSQL", "System design"],
    author: "Jamie",
    initials: "J",
    code: "// Persist both in one transaction\nawait tx.insert(posts).values(post);\nawait tx.insert(outboxJobs).values(job);",
    reply: "Persist the event with the data, then let a retryable worker deliver it asynchronously.",
    replyLabel: "Example reply",
  },
  {
    id: "suggestion",
    label: "Suggestion",
    icon: Lightbulb,
    title: "Make external API calls fail predictably",
    description:
      "A request timeout and a clear recovery path can prevent an interface from loading indefinitely.",
    tags: ["TypeScript", "Reliability"],
    author: "Sam",
    initials: "S",
    code: "const signal = AbortSignal.timeout(5000);\nconst response = await fetch(url, { signal });",
    reply: "Consider retries only for appropriate, safe-to-repeat requests, with bounded backoff.",
    replyLabel: "Example reply",
  },
] as const;

export default function CommunityPreview() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl shadow-primary/10">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Code className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold">Community preview</span>
        </div>
        <span className="text-xs text-muted-foreground">Interactive example</span>
      </div>

      <div className="p-3 sm:p-5">
        <Tabs defaultValue="doubt" className="w-full">
          <TabsList
            aria-label="Preview content types"
            className="grid h-auto w-full grid-cols-3 gap-1 rounded-lg bg-muted p-1"
          >
            {examples.map(({ id, label, icon: Icon }) => (
              <TabsTrigger
                key={id}
                value={id}
                className="min-w-0 gap-1.5 px-1 py-2 text-xs sm:px-3 sm:text-sm data-[state=active]:bg-background data-[state=active]:text-foreground"
              >
                <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {examples.map((example) => (
            <TabsContent key={example.id} value={example.id} className="mt-4">
              <m.div
                initial={reduceMotion ? false : { y: 6, opacity: 0.88 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.2 }}
                className="space-y-4"
              >
                <article className="rounded-xl border bg-background/70 p-3.5 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {example.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{example.author}</p>
                        <p className="text-xs text-muted-foreground">Example post</p>
                      </div>
                    </div>
                    <span className="whitespace-nowrap rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
                      {example.label}
                    </span>
                  </div>

                  <h2 className="mt-4 text-base font-semibold leading-snug sm:text-lg">
                    {example.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {example.description}
                  </p>

                  <div className="mt-4 overflow-hidden rounded-lg border bg-muted/40">
                    <div className="flex items-center gap-1.5 border-b px-3 py-2 text-xs text-muted-foreground">
                      <Braces className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Code snippet
                    </div>
                    <pre
                      tabIndex={0}
                      aria-label="Example code"
                      className="overflow-x-auto p-3 text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:text-[13px]"
                    >
                      <code>{example.code}</code>
                    </pre>
                  </div>

                  <ul aria-label="Example tags" className="mt-4 flex flex-wrap gap-2">
                    {example.tags.map((tag) => (
                      <li key={tag} className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {tag}
                      </li>
                    ))}
                  </ul>

                  <div aria-label="Illustrative engagement actions" className="mt-4 flex items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      {example.id === "doubt"
                        ? <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        : <Heart className="h-4 w-4" aria-hidden="true" />}
                      {example.id === "doubt" ? "Votes" : "Likes"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      {example.id === "doubt" ? "Answers" : "Comments"}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1.5">
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                      Save
                    </span>
                  </div>
                </article>

                <div className="flex gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5 sm:p-4">
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-primary">{example.replyLabel}</p>
                    <p className="mt-1 text-sm leading-relaxed">{example.reply}</p>
                  </div>
                </div>
              </m.div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
